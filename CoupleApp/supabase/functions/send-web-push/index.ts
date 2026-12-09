import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async req=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
  if(req.method!=="POST")return new Response("Method not allowed",{status:405,headers:cors});
  try{
    const url=Deno.env.get("SUPABASE_URL")!, anon=Deno.env.get("SUPABASE_ANON_KEY")!, service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const auth=req.headers.get("Authorization")||"";
    const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}}});
    const {data:{user},error:userError}=await userClient.auth.getUser();
    if(userError||!user)return new Response(JSON.stringify({error:"Unauthorized"}),{status:401,headers:{...cors,"Content-Type":"application/json"}});
    const {message_id}=await req.json();
    if(typeof message_id!=="string")return new Response(JSON.stringify({error:"message_id required"}),{status:400,headers:{...cors,"Content-Type":"application/json"}});
    const admin=createClient(url,service);
    const {data:message,error}=await admin.from("messages").select("id,pair_id,sender_id,title,body,theme").eq("id",message_id).single();
    if(error||!message||message.sender_id!==user.id)return new Response(JSON.stringify({error:"Message not found"}),{status:404,headers:{...cors,"Content-Type":"application/json"}});
    const {data:members}=await admin.from("pair_members").select("user_id").eq("pair_id",message.pair_id).neq("user_id",user.id);
    const recipients=(members||[]).map(x=>x.user_id);
    if(!recipients.length)return new Response(JSON.stringify({sent:0}),{headers:{...cors,"Content-Type":"application/json"}});
    const {data:subs}=await admin.from("push_subscriptions").select("id,subscription").in("user_id",recipients);
    const publicKey=Deno.env.get("VAPID_PUBLIC_KEY")!, privateKey=Deno.env.get("VAPID_PRIVATE_KEY")!, subject=Deno.env.get("VAPID_SUBJECT")||"mailto:admin@example.com";
    webpush.setVapidDetails(subject,publicKey,privateKey);
    const payload=JSON.stringify({title:message.title,body:message.body,url:"/CoupleApp/?message="+message.id});
    let sent=0;
    for(const sub of subs||[]){
      try{await webpush.sendNotification(sub.subscription,payload);sent++}
      catch(e){if(e.statusCode===404||e.statusCode===410)await admin.from("push_subscriptions").delete().eq("id",sub.id);console.error("Push send failed",e)}
    }
    return new Response(JSON.stringify({sent}),{headers:{...cors,"Content-Type":"application/json"}});
  }catch(e){console.error(e);return new Response(JSON.stringify({error:"Push dispatch failed"}),{status:500,headers:{...cors,"Content-Type":"application/json"}})}
});
