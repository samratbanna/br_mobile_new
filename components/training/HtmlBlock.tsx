import React, {useMemo, useState} from 'react';
import {Linking} from 'react-native';
import WebView from 'react-native-webview';
import {BRAND, DARK, FLEX_FONT_URL} from '~/components/training/theme';

const FONT = "font-family:'Google Sans Flex',-apple-system,Roboto,Helvetica,Arial,sans-serif;";

/** Same styles as the web: `.lsdesc` (session page) and `RichHtml` (training page) */
const STYLES = {
  light: `
body{${FONT}font-variation-settings:"wdth" 92;font-size:16px;line-height:24px;letter-spacing:.4px;color:#000}
p{margin:0 0 16px}
h1,h2,h3{font-weight:600;font-variation-settings:"wdth" 100;margin:0 0 16px}
h1{font-size:28px;line-height:42px}h2{font-size:24px;line-height:36px}h3{font-size:18px;line-height:27px}
ul,ol{margin:0 0 20px;padding-left:40px}li{margin:0 0 16px}li>p:last-child{margin-bottom:0}
a{color:${BRAND};font-weight:700;text-decoration:underline}
img{max-width:100%;height:auto;border-radius:16px}
iframe{max-width:100%;border:0;border-radius:16px}
blockquote{margin:0 0 16px;padding-left:16px;border-left:4px solid #dfe1e5;color:#41464f}`,
  dark: `
body{${FONT}font-variation-settings:"wdth" 92;font-size:14px;line-height:20px;letter-spacing:.4px;color:${DARK.text}}
h1,h2,h3,h4{font-size:16px;line-height:20px;font-weight:500;letter-spacing:.2px;font-variation-settings:"wdth" 100;margin:20px 0 8px}
p{margin:0 0 12px}strong{font-weight:600}
ul,ol{margin:0 0 12px;padding-left:20px}li{margin:0 0 4px}
img{display:block;max-width:100%;height:auto;border-radius:16px;margin:20px 0}
iframe{max-width:100%;border:0;border-radius:16px}
a{color:${DARK.accent};text-decoration:underline}`,
};

/**
 * HTML from the admin's editor, as high as its content, so it sits inside the
 * page's own scroll. Links open in the browser.
 */
export const HtmlBlock = ({html, tone = 'light'}: {html: string; tone?: 'light' | 'dark'}) => {
  const [height, setHeight] = useState(60);
  const doc = useMemo(
    () => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="${FLEX_FONT_URL}">
<style>html,body{margin:0;padding:0;background:transparent;-webkit-text-size-adjust:100%}
#c{overflow:hidden;overflow-wrap:anywhere}${STYLES[tone]}
#c>:first-child{margin-top:0}#c>:last-child{margin-bottom:0}</style></head><body><div id="c">${html || '<p>No content</p>'}</div>
<script>
var last=0,box=document.getElementById('c');
function send(){var h=Math.ceil(box.getBoundingClientRect().height);if(h&&h!==last){last=h;window.ReactNativeWebView.postMessage(String(h));}}
if(window.ResizeObserver)new ResizeObserver(send).observe(box);
window.addEventListener('load',send);setTimeout(send,300);setTimeout(send,1200);
</script></body></html>`,
    [html, tone],
  );
  return (
    <WebView
      originWhitelist={['*']}
      source={{html: doc}}
      style={{height, backgroundColor: 'transparent', opacity: 0.99}}
      scrollEnabled={false}
      textZoom={100}
      onMessage={e => {
        const h = Number(e.nativeEvent.data);
        if (h > 0) setHeight(h);
      }}
      onShouldStartLoadWithRequest={req => {
        // the block itself
        if (req.url === 'about:blank' || req.url.startsWith('data:')) return true;
        // an embed inside the content
        if (req.isTopFrame === false) return true;
        Linking.openURL(req.url).catch(() => {});
        return false;
      }}
    />
  );
};
