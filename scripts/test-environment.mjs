import {chromium} from 'playwright-core';
import {existsSync} from 'node:fs';
import {join} from 'node:path';

export const base=process.env.ECHO_URL||'http://127.0.0.1:4177/';
const systemChrome=process.env.ProgramFiles && join(process.env.ProgramFiles,'Google','Chrome','Application','chrome.exe');
export const browserPath=process.env.ECHO_CHROME||
  (systemChrome && existsSync(systemChrome)?systemChrome:chromium.executablePath());
