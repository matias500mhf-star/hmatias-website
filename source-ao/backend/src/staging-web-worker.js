const PUBLIC_DATA_PATHS=new Set([
  '/data/public-catalog.json',
  '/data/opportunities.json',
  '/data/source-registry.json'
]);

const PRIVATE_DESK_PATHS=new Set([
  '/verification-desk.html',
  '/review-desk.html',
  '/sourcing-desk.html'
]);

function normalizePath(pathname){
  let value=String(pathname||'/');
  try{value=decodeURIComponent(value);}catch{return null;}
  return `/${value.split('/').filter(Boolean).join('/')}`.toLowerCase();
}

export function shouldBlockStagingPath(pathname){
  const path=normalizePath(pathname);
  if(!path)return true;

  if(path==='/data'||path.startsWith('/data/')){
    return !PUBLIC_DATA_PATHS.has(path);
  }
  if(path==='/backend'||path.startsWith('/backend/'))return true;
  if(path==='/docs'||path.startsWith('/docs/'))return true;
  if(PRIVATE_DESK_PATHS.has(path))return true;
  return false;
}

export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(shouldBlockStagingPath(url.pathname)){
      return new Response('Not found',{
        status:404,
        headers:{
          'cache-control':'no-store',
          'content-type':'text/plain; charset=utf-8',
          'x-robots-tag':'noindex, nofollow'
        }
      });
    }
    return env.ASSETS.fetch(request);
  }
};
