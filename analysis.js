// Pure functions shared by the offline UI and the test suite.
const Audit = (() => {
  function username(record) {
    const field = record?.string_list_data?.[0];
    let fromUrl;
    if (field?.href) {
      try {
        const url = new URL(field.href);
        if (/^(www\.)?instagram\.com$/.test(url.hostname)) {
          fromUrl = url.pathname.match(/^\/(?:_u\/)?([^/]+)\/?$/)?.[1];
        }
      } catch { /* Fall back to the other fields. */ }
    }
    for (const raw of [field?.value, fromUrl, record?.title]) {
      const name = typeof raw === 'string' && raw.trim().replace(/^@/, '').toLowerCase();
      if (name && /^[a-z0-9_](?:[a-z0-9_.]{0,28}[a-z0-9_])?$/.test(name)) return name;
    }
    throw Error('Unrecognized account record. Check the export format.');
  }

  async function parse(files) {
    const followers = new Set(), following = new Set();
    const parts = {followers: [], following: []};
    let bytes = 0;
    for (const file of files) {
      const match = /^(followers|following)(?:_(\d+))?\.json$/i.exec(file.name);
      if (!match) throw Error('Select only followers and following JSON files from one export.');
      const kind = match[1].toLowerCase();
      parts[kind].push(Number(match[2] || 1));
      bytes += file.size;
      if (bytes > 50 * 1024 * 1024) throw Error('Maximum total size is 50 MB per snapshot.');
      let data;
      try { data = JSON.parse((await file.text()).replace(/^\uFEFF/, '')); }
      catch { throw Error('Could not read JSON. Extract the archive and try again.'); }
      const list = Array.isArray(data) ? data : data?.['relationships_' + kind];
      if (!Array.isArray(list)) throw Error('Unexpected file structure. Check the export format.');
      const target = kind === 'followers' ? followers : following;
      for (const record of list) target.add(username(record));
    }
    for (const group of Object.values(parts)) {
      if (!group.length) throw Error('Select both followers and following files together.');
      if (group.sort((a,b) => a-b).some((n,i) => n !== i+1))
        throw Error('Duplicate or missing file numbers. Include every part once, starting from 1.');
    }
    return {followers, following};
  }

  function summarize({followers,following}) {
    const groups = {mutual: [], outgoing: [], incoming: []};
    for (const name of following) groups[followers.has(name) ? 'mutual' : 'outgoing'].push(name);
    for (const name of followers) if (!following.has(name)) groups.incoming.push(name);
    return groups;
  }

  function compare(now, before) {
    const diff = (a,b) => [...a].filter(x => !b.has(x));
    return {
      joined: diff(now.followers, before.followers),
      missing: diff(before.followers, now.followers),
      added: diff(now.following, before.following),
      removed: diff(before.following, now.following)
    };
  }
  return {parse, summarize, compare};
})();
if (typeof module !== 'undefined') module.exports = Audit;
