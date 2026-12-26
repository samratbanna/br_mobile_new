import React, {useState} from 'react';
import {Linking} from 'react-native';
import WebView from 'react-native-webview';
import {palette} from '~/lib/theme';

/**
 * Text session ka HTML (admin ke editor se) — apni height ke saath, taaki
 * ScrollView ke andar poora dikhe. Link bahar browser me khulte hain.
 */
export const HtmlBlock = ({html}: {html: string}) => {
  const [height, setHeight] = useState(120);
  const doc = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>
body{margin:0;padding:0;font-family:-apple-system,Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:${palette.body};word-wrap:break-word}
img,video,iframe{max-width:100%;height:auto;border-radius:14px}
a{color:${palette.primaryText};font-weight:600}
h1,h2,h3{line-height:1.3;color:${palette.text};letter-spacing:-0.01em}
blockquote{margin:12px 0;padding:10px 14px;border-left:3px solid ${palette.primary};background:${palette.primarySoft};border-radius:10px}
ul,ol{padding-left:22px}
</style></head><body><div id="c">${html || '<p>No content</p>'}</div>
<script>
function send(){window.ReactNativeWebView.postMessage(String(document.getElementById('c').scrollHeight+16));}
window.addEventListener('load',send);setTimeout(send,300);setTimeout(send,1200);
</script></body></html>`;
  return (
    <WebView
      originWhitelist={['*']}
      source={{html: doc}}
      style={{height, backgroundColor: 'transparent'}}
      scrollEnabled={false}
      onMessage={e => {
        const h = Number(e.nativeEvent.data);
        if (h > 0 && Math.abs(h - height) > 4) setHeight(h);
      }}
      onShouldStartLoadWithRequest={req => {
        // pehla load (html) chalne do; link pe tap → bahar browser
        if (req.url === 'about:blank' || req.url.startsWith('data:')) return true;
        // content ke andar ka embed (iframe) — wahi chale
        if ((req as any).isTopFrame === false) return true;
        Linking.openURL(req.url).catch(() => {});
        return false;
      }}
    />
  );
};
