import { pathToFileURL } from 'node:url';

const API = 'https://discord.com/api/v10';
const APP = '1578669043722752081';
const snowflake = /^\d{17,20}$/;
const crossposted = 1 << 1;
const sourceDeleted = 1 << 3;

class CheckError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

function configured(env) {
  const credential = env.DISCORD_PATCH_WATCH_TOKEN;
  const [guild, channel, extra] = (env.DISCORD_PATCH_WATCH_CHANNEL || '').split(':');
  if (typeof credential !== 'string' || !credential.trim()) throw new CheckError('TOKEN_UNSET');
  if (!snowflake.test(guild || '') || !snowflake.test(channel || '') || extra !== undefined)
    throw new CheckError('CHANNEL_UNSET_OR_INVALID');
  return { credential, guild, channel };
}

async function getJSON(fetcher, route, credential) {
  const signal = AbortSignal.timeout(8000);
  let response;
  try {
    response = await fetcher(API + route, {
      method: 'GET',
      redirect: 'error',
      headers: { Authorization: 'Bot ' + credential, Accept: 'application/json' },
      signal,
    });
  } catch {
    throw new CheckError('DISCORD_UNREACHABLE');
  }
  if (!response.ok) {
    const code = [401, 403, 404, 429].includes(response.status)
      ? 'DISCORD_HTTP_' + response.status
      : 'DISCORD_HTTP_ERROR';
    throw new CheckError(code);
  }
  try {
    return await response.json();
  } catch {
    throw new CheckError('DISCORD_BAD_RESPONSE');
  }
}

export function relayStatus(channel, messages) {
  if (!Array.isArray(messages)) throw new CheckError('DISCORD_BAD_RESPONSE');
  const relays = messages.filter((row) => {
    const source = row?.message_reference;
    return row?.channel_id === channel &&
      Number.isSafeInteger(row?.flags) && Boolean(row.flags & crossposted) &&
      !(row.flags & sourceDeleted) &&
      snowflake.test(source?.guild_id || '') &&
      snowflake.test(source?.channel_id || '') &&
      snowflake.test(source?.message_id || '') &&
      source.channel_id !== channel;
  });
  if (!relays.length) return 'CHANNEL_OK_NO_RECENT_RELAY';
  const readable = relays.some((row) =>
    (typeof row.content === 'string' && row.content.trim().length > 0) ||
    (Array.isArray(row.embeds) && row.embeds.some((embed) =>
      [embed?.title, embed?.description].some((text) => typeof text === 'string' && text.trim()))),
  );
  return readable ? 'CHANNEL_OK_RELAY_READABLE' : 'CHANNEL_OK_RELAY_CONTENT_EMPTY';
}

export async function checkDiscord(env, fetcher = fetch) {
  const { credential, guild, channel } = configured(env);
  const bot = await getJSON(fetcher, '/users/@me', credential);
  if (!bot?.bot || bot?.id !== APP) throw new CheckError('UNEXPECTED_BOT_IDENTITY');
  const target = await getJSON(fetcher, '/channels/' + channel, credential);
  if (target?.id !== channel || target?.guild_id !== guild || target?.type !== 0)
    throw new CheckError('UNEXPECTED_CHANNEL_IDENTITY');
  const items = await getJSON(fetcher, '/channels/' + channel + '/messages?limit=10', credential);
  return relayStatus(channel, items);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(await checkDiscord(process.env));
  } catch (error) {
    console.error(error instanceof CheckError ? error.code : 'PATCH_WATCH_FAILED');
    process.exitCode = 1;
  }
}
