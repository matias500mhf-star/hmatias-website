const EMPTY_SNCP_JSON=/^sncp_json_invalid\(.*;bytes=0;prefix=empty;attempts=\d+\)$/;

export function isSncpUpstreamFailure(error){
  const value=String(error||'');
  return /^sncp_http_(?:408|425|429|5\d{2})$/.test(value)
    ||value==='sncp_timeout'
    ||value==='sncp_network_error'
    ||EMPTY_SNCP_JSON.test(value);
}
