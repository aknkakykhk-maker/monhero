const {chromium}=require('playwright');
const launch=chromium.launch.bind(chromium);
chromium.launch=(opts)=>launch({...opts,executablePath:process.env.CHROME||'/usr/bin/chromium',args:[...opts?.args||[],'--no-sandbox','--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});
