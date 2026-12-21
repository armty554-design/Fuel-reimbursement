const https = require('https');
const fs = require('fs');

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return fetchUrl(res.headers.location).then(resolve);
      }
      let d = '';
      res.on('data', chunk => d += chunk);
      res.on('end', () => resolve(d));
    }).on('error', reject);
  });
}

const monthsToFetch = [
  { 
    key: '01', 
    name: 'มกราคม 2569', 
    compGid: '1705387900', 
    diffGid: '2144916075',
    tanksGid: '1580669641',
    detailGid: '277935568'
  },
  { key: '03', name: 'มีนาคม 2569', compGid: '1372603448', diffGid: '1766239945' },
  { key: '04', name: 'เมษายน 2569', compGid: '148629339', diffGid: '2074752255' },
  { key: '05', name: 'พฤษภาคม 2569', compGid: '448001912', diffGid: '1427241011' },
  { key: '06', name: 'มิถุนายน 2569', compGid: '403366828', diffGid: '1862188402' },
  { key: '07', name: 'กรกฎาคม 2569', compGid: '845798235', diffGid: '445467613' },
  { key: '08', name: 'สิงหาคม 2569', compGid: '1565238636', diffGid: '1456535403' },
  { key: '09', name: 'กันยายน 2569', compGid: '771609346', diffGid: '582576194' },
  { 
    key: '10', 
    name: 'ตุลาคม 2569', 
    compGid: '1923881986', 
    diffGid: '1173352041',
    tanksGid: '375387489',
    detailGid: '29931557'
  },
  {
    key: '11',
    name: 'พฤศจิกายน 2569',
    compGid: '965952839',
    diffGid: '822357899',
    tanksGid: '1330045554',
    detailGid: '861334704'
  },
  {
    key: '12',
    name: 'ธันวาคม 2569',
    compGid: '1792864549',
    diffGid: '1195506991',
    tanksGid: '883599154',
    detailGid: '1033889378'
  }
];

async function main() {
  const base = 'https://docs.google.com/spreadsheets/d/1EBABef97HhkgSBbh4thuiJ8Twey8pKvsWJuJlaf1ws8/export?format=csv&gid=';
  for (const m of monthsToFetch) {
    console.log(`Fetching month ${m.name} (${m.key})...`);
    try {
      const compCsv = await fetchUrl(base + m.compGid);
      fs.writeFileSync(`doc2_comp_${m.key}.csv`, compCsv, 'utf8');
      console.log(`  Saved doc2_comp_${m.key}.csv (${compCsv.length} bytes)`);

      const diffCsv = await fetchUrl(base + m.diffGid);
      fs.writeFileSync(`doc2_diff_${m.key}.csv`, diffCsv, 'utf8');
      console.log(`  Saved doc2_diff_${m.key}.csv (${diffCsv.length} bytes)`);

      if (m.tanksGid) {
        const tanksCsv = await fetchUrl(base + m.tanksGid);
        fs.writeFileSync(`doc2_tanks_${m.key}.csv`, tanksCsv, 'utf8');
        console.log(`  Saved doc2_tanks_${m.key}.csv (${tanksCsv.length} bytes)`);
      }

      if (m.detailGid) {
        const detailCsv = await fetchUrl(base + m.detailGid);
        fs.writeFileSync(`doc2_detail_${m.key}.csv`, detailCsv, 'utf8');
        console.log(`  Saved doc2_detail_${m.key}.csv (${detailCsv.length} bytes)`);
      }
    } catch (e) {
      console.error(`Error month ${m.key}:`, e.message);
    }
  }
}

main().then(() => {
  console.log('All months downloaded successfully!');
  process.exit(0);
}).catch(err => {
  console.error('Download failed:', err);
  process.exit(1);
});
