const web=require('web-push'),fs=require('fs'),db=new(require('node:sqlite').DatabaseSync)('jobs.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS jobs(token TEXT PRIMARY KEY, sub TEXT, due INTEGER)')
if(!fs.existsSync('vapid.json'))fs.writeFileSync('vapid.json',JSON.stringify(web.generateVAPIDKeys()),{mode:0o600})
const keys=require('./vapid.json')
web.setVapidDetails(process.env.CONTACT||'mailto:admin@example.org',keys.publicKey,keys.privateKey)
require('http').createServer(async(req,res)=>{
function reply(code,data='',type='text/plain'){res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store'});res.end(data)}
try{
let path=req.url=='/'?'/index.html':req.url
if(path==='/key')return reply(200,keys.publicKey)
let type={'/app.webmanifest':'application/manifest+json','/index.html':'text/html; charset=utf-8','/sw.js':'text/javascript','/apple-touch-icon.png':'image/png'}[path]
if(typeof type==='string')return reply(200,fs.readFileSync('public'+path),type)
if(path!='/schedule'||req.method!='POST'||req.headers['content-type']!='application/json'||req.headers['sec-fetch-site']==='cross-site')return reply(404)
let body='';for await(let c of req){body+=c;if(body.length>5000)return reply(413)}
let {token,sub,delay}=JSON.parse(body),url=new URL(sub.endpoint)
if(!/^\d{20,55}$/.test(token)||!Number.isFinite(delay)||delay>90000000||!['https://web.push.apple.com','https://fcm.googleapis.com','https://updates.push.services.mozilla.com'].includes(url.origin)||url.username||url.password)return reply(400)
if(delay>0)db.prepare('INSERT OR REPLACE INTO jobs VALUES(?,?,?)').run(token,JSON.stringify(sub),Date.now()+delay)
else db.prepare('DELETE FROM jobs WHERE token=?').run(token)
reply(200,'ok')
}catch{reply(400)}
}).listen(8080,'127.0.0.1')
setInterval(()=>{for(let j of db.prepare('DELETE FROM jobs WHERE due<=? RETURNING sub').all(Date.now()))web.sendNotification(JSON.parse(j.sub),null,{TTL:3600}).catch(e=>console.error('Push mislukt',e.statusCode))},1000)
