import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

/// Typed error returned by the SOURCE AO API client.
class SourceAoApiException implements Exception {
  const SourceAoApiException({
    required this.statusCode,
    required this.code,
    required this.message,
  });

  final int statusCode;
  final String code;
  final String message;

  @override
  String toString() => 'SourceAoApiException($statusCode, $code): $message';
}

/// Receipt for a registered Smart RFQ.
///
/// [statusPath] contains a private bearer token in its query string. Keep it
/// private, do not log it, and only share it with the requester.
class SourceAoRequestReceipt {
  const SourceAoRequestReceipt({
    required this.id,
    required this.reference,
    required this.status,
    required this.statusPath,
    required this.createdAt,
    required this.itemCount,
  });

  final String id;
  final String reference;
  final String status;
  final String statusPath;
  final String createdAt;
  final int itemCount;

  factory SourceAoRequestReceipt.fromJson(Map<String, dynamic> json) {
    final path = json['status_path'];
    final id = json['id'];
    final reference = json['reference'];
    if (id is! String ||
        !RegExp(r'^sr_[a-f0-9-]{36}$').hasMatch(id) ||
        reference is! String ||
        path is! String ||
        path.isEmpty) {
      throw const FormatException('The API returned an invalid RFQ receipt.');
    }

    return SourceAoRequestReceipt(
      id: id,
      reference: reference,
      status: json['status'] is String ? json['status'] as String : 'received',
      statusPath: path,
      createdAt:
          json['created_at'] is String ? json['created_at'] as String : '',
      itemCount: json['item_count'] is int ? json['item_count'] as int : 0,
    );
  }
}

/// HTTP client for the SOURCE AO Smart RFQ and private tracking endpoints.
///
/// Pass the HTTPS origin of the SOURCE AO Worker as [apiOrigin]. The current
/// API accepts JSON at POST /api/sourcing-requests and returns a private
/// tokenised status_path. The same client works in Flutter mobile and web:
/// it does not depend on dart:io or a multipart upload.
///
/// File uploads are intentionally not exposed here. The current Worker has
/// no confirmed R2 binding or upload endpoint; do not simulate an upload by
/// sending a local file path as an attachment key.
class SourceAoApiService {
  SourceAoApiService({
    required Uri apiOrigin,
    http.Client? client,
    this.timeout = const Duration(seconds: 15),
  })  : apiOrigin = _validatedOrigin(apiOrigin),
        _client = client ?? http.Client(),
        _ownsClient = client == null;

  final Uri apiOrigin;
  final http.Client _client;
  final bool _ownsClient;
  final Duration timeout;

  static Uri _validatedOrigin(Uri value) {
    if (value.scheme != 'https' ||
        value.host.isEmpty ||
        value.userInfo.isNotEmpty ||
        value.hasQuery ||
        value.hasFragment ||
        (value.path.isNotEmpty && value.path != '/')) {
      throw ArgumentError.value(
        value,
        'apiOrigin',
        'Provide an HTTPS origin without a path, query or fragment.',
      );
    }
    return Uri(scheme: 'https', host: value.host, port: value.hasPort ? value.port : null);
  }

  Uri _endpoint(String path) => apiOrigin.replace(path: path);

  Map<String, dynamic> _decode(http.Response response) {
    try {
      final decoded = jsonDecode(response.body);
      if (decoded is Map<String, dynamic>) return decoded;
      throw const FormatException('Expected a JSON object.');
    } on FormatException {
      throw SourceAoApiException(
        statusCode: response.statusCode,
        code: 'invalid_api_response',
        message: 'The SOURCE AO API returned an unreadable response.',
      );
    }
  }

  Never _throwApiError(http.Response response, Map<String, dynamic> body) {
    final error = body['error'];
    final code = error is Map<String, dynamic> && error['code'] is String
        ? error['code'] as String
        : 'request_failed';
    final message = error is Map<String, dynamic> && error['message'] is String
        ? error['message'] as String
        : 'The SOURCE AO request could not be completed.';
    throw SourceAoApiException(
      statusCode: response.statusCode,
      code: code,
      message: message,
    );
  }

  /// Registers a Smart RFQ using the same JSON contract as the web form.
  ///
  /// Reuse the same 64-character [clientToken] when retrying the same
  /// submission. Generate a new token only when the user changes the payload.
  Future<SourceAoRequestReceipt> submitRfq({
    required Map<String, dynamic> fields,
    required String clientToken,
  }) async {
    if (!RegExp(r'^[a-f0-9]{64}$').hasMatch(clientToken)) {
      throw ArgumentError.value(clientToken, 'clientToken', 'Expected 64 lowercase hexadecimal characters.');
    }
    if (fields['consent'] != true) {
      throw ArgumentError.value(fields['consent'], 'fields.consent', 'Explicit consent is required.');
    }

    final payload = <String, dynamic>{
      ...fields,
      'rfq_version': 1,
      'client_token': clientToken,
    };

    try {
      final response = await _client
          .post(
            _endpoint('/api/sourcing-requests'),
            headers: const {
              'accept': 'application/json',
              'content-type': 'application/json',
            },
            body: jsonEncode(payload),
          )
          .timeout(timeout);

      final body = _decode(response);
      if (response.statusCode != 200 && response.statusCode != 201) {
        _throwApiError(response, body);
      }
      if (body['ok'] != true || body['request'] is! Map<String, dynamic>) {
        throw const SourceAoApiException(
          statusCode: 502,
          code: 'unconfirmed_registration',
          message: 'The API did not confirm that the RFQ was registered.',
        );
      }
      return SourceAoRequestReceipt.fromJson(
        body['request'] as Map<String, dynamic>,
      );
    } on TimeoutException {
      throw const SourceAoApiException(
        statusCode: 408,
        code: 'request_timeout',
        message: 'The connection timed out. Retry with the same client token.',
      );
    }
  }

  /// Retrieves the request projection using the private status path returned
  /// by [submitRfq]. The token is never placed in logs or copied to another
  /// host.
  Future<Map<String, dynamic>> trackRfq({
    required String statusPath,
  }) async {
    final uri = _validatedPrivatePath(
      statusPath,
      RegExp(r'^/api/sourcing-requests/sr_[a-f0-9-]{36}$'),
    );
    return _getPrivate(uri);
  }

  /// Retrieves a purchase order through its private, tokenised tracking path.
  Future<Map<String, dynamic>> trackPurchaseOrder({
    required String statusPath,
  }) async {
    final uri = _validatedPrivatePath(
      statusPath,
      RegExp(r'^/api/purchase-orders/po_[a-f0-9-]{36}$'),
    );
    return _getPrivate(uri);
  }

  Uri _validatedPrivatePath(String statusPath, RegExp allowedPath) {
    final uri = apiOrigin.resolveUri(Uri.parse(statusPath));
    final token = uri.queryParameters['token'] ?? '';
    if (uri.origin != apiOrigin.origin ||
        !allowedPath.hasMatch(uri.path) ||
        !RegExp(r'^[a-f0-9]{64}$').hasMatch(token) ||
        uri.fragment.isNotEmpty) {
      throw ArgumentError.value(
        statusPath,
        'statusPath',
        'The private tracking path is invalid or belongs to another origin.',
      );
    }
    return uri;
  }

  Future<Map<String, dynamic>> _getPrivate(Uri uri) async {
    try {
      final response = await _client
          .get(uri, headers: const {'accept': 'application/json'})
          .timeout(timeout);
      final body = _decode(response);
      if (response.statusCode != 200 || body['ok'] != true) {
        _throwApiError(response, body);
      }
      return body;
    } on TimeoutException {
      throw const SourceAoApiException(
        statusCode: 408,
        code: 'tracking_timeout',
        message: 'The tracking request timed out. Please retry.',
      );
    }
  }

  void close() {
    if (_ownsClient) _client.close();
  }
}
