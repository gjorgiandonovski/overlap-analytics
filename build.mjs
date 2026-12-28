// Optional single-file distribution, with asset notices and script hashes.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read = path => readFileSync(path,'utf8').replaceAll('\r\n','\n');
const embed = (path,mime) => 'data:'+mime+';base64,'+readFileSync(path).toString('base64');
const css = read('style.css').replace(/url\((assets\/[^)]+\.ttf)\)/g,(_,path)=>'url('+embed(path,'font/ttf')+')');
const notices = ['assets/OFL.txt','assets/Lucide-LICENSE.txt'].map(read).join('\n');
const hashes=[];
const html=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replaceAll('assets/mark.svg',embed('assets/mark.svg','image/svg+xml'))
  .replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>{
    const js=read(src);
    hashes.push("'sha256-"+createHash('sha256').update(js).digest('base64')+"'");
    return '<script>'+js+'</script>';
  })
  .replace("script-src 'self'",'script-src '+hashes.join(' '))
  .replace("font-src 'self'",'font-src data:')
  .replace('</body>',()=>'<!--\n'+notices.replaceAll('-->', '-- >')+'\n-->\n</body>');
writeFileSync('Overlap.html', html);
