import test from 'node:test';
import assert from 'node:assert/strict';
import { checkDiscord, relayStatus } from '../scripts/discord-patch-watch.mjs';

const guild='123456789012345670', channel='123456789012345671';
const app='1578669043722752081';
const env={DISCORD_PATCH_WATCH_TOKEN:'only-a-test-value',DISCORD_PATCH_WATCH_CHANNEL:guild+':'+channel};
const relay={ channel_id:channel, flags:2, content:'untrusted test text',
  message_reference:{guild_id:'223456789012345670',channel_id:'223456789012345671',
    message_id:'223456789012345672'} };

test('only private configured channel is read; identity and permission are proven by three bounded GETs', async () => {
  const calls=[];
  const fetcher=async (url, opts) => {
    assert.equal(opts.method,'GET');
    assert.equal(opts.redirect,'error');
    assert.equal(opts.headers.Authorization,'Bot only-a-test-value');
    assert.ok(opts.signal instanceof AbortSignal);
    calls.push(url);
    if(calls.length===1)return Response.json({id:app,bot:true});
    if(calls.length===2)return Response.json({id:channel,guild_id:guild,type:0});
    return Response.json([relay]);
  };
  assert.equal(await checkDiscord(env,fetcher),'CHANNEL_OK_RELAY_READABLE');
  assert.deepEqual(calls,[
    'https://discord.com/api/v10/users/@me',
    'https://discord.com/api/v10/channels/'+channel,
    'https://discord.com/api/v10/channels/'+channel+'/messages?limit=10',
  ]);
});

test('wrong bot, wrong channel, missing secrets and forbidden access fail without logging secrets', async () => {
  const reject = (error) => ({code:error});
  await assert.rejects(checkDiscord({},()=>assert.fail('never fetch')),reject('TOKEN_UNSET'));
  await assert.rejects(checkDiscord({...env,DISCORD_PATCH_WATCH_CHANNEL:'public/id'},()=>assert.fail('never fetch')),reject('CHANNEL_UNSET_OR_INVALID'));
  await assert.rejects(checkDiscord(env,async()=>Response.json({id:'wrong',bot:true})),reject('UNEXPECTED_BOT_IDENTITY'));
  let n=0;
  await assert.rejects(checkDiscord(env,async()=>++n===1?Response.json({id:app,bot:true}):Response.json({id:channel,guild_id:'wrong',type:0})),reject('UNEXPECTED_CHANNEL_IDENTITY'));
  await assert.rejects(checkDiscord(env,async()=>new Response('private response body',{status:403})),reject('DISCORD_HTTP_403'));
  await assert.rejects(checkDiscord(env,async()=>{throw Error('private response body');}),reject('DISCORD_UNREACHABLE'));
});

test('only real, present crossposts count; empty content and no crosspost are different', () => {
  assert.equal(relayStatus(channel,[{...relay,flags:0},{...relay,flags:10},{...relay,channel_id:guild}]),'CHANNEL_OK_NO_RECENT_RELAY');
  assert.equal(relayStatus(channel,[{...relay,content:'',embeds:[]}]),'CHANNEL_OK_RELAY_CONTENT_EMPTY');
  assert.equal(relayStatus(channel,[{...relay,content:'',embeds:[{title:'Synthetic patch'}]}]),'CHANNEL_OK_RELAY_READABLE');
});
