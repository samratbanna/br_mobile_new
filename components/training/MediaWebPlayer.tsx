import React, {useMemo} from 'react';
import WebView from 'react-native-webview';

export type MediaTick = {type: 'tick' | 'ended' | 'error'; t?: number; d?: number; playing?: boolean};

/**
 * Apni bucket ki video / audio — HTML5 player WebView me (app me native
 * player nahi hai, aur naya native module har whitelabel app ka rebuild
 * maangta). Har 5 sec position bhejta hai; `start` se resume.
 */
export const MediaWebPlayer = ({
  kind,
  url,
  start = 0,
  poster,
  height,
  onEvent,
}: {
  kind: 'video' | 'audio';
  url: string;
  start?: number;
  poster?: string;
  height: number;
  onEvent: (e: MediaTick) => void;
}) => {
  const html = useMemo(
    () => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>html,body{margin:0;height:100%;background:${kind === 'video' ? '#000' : 'transparent'};display:flex;align-items:center}
video{width:100%;height:100%;background:#000}audio{width:100%}</style></head><body>
<${kind} id="m" controls playsinline webkit-playsinline preload="metadata" controlsList="nodownload noplaybackrate"></${kind}>
<script>(function(){
var m=document.getElementById('m');var start=${Math.max(0, Math.floor(start || 0))};
m.src=${JSON.stringify(url)};${poster && kind === 'video' ? `m.poster=${JSON.stringify(poster)};` : ''}
function send(o){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify(o));}
m.addEventListener('contextmenu',function(e){e.preventDefault();});
m.addEventListener('loadedmetadata',function(){if(start>5&&start<(m.duration||0)-10){m.currentTime=start;}});
m.addEventListener('ended',function(){send({type:'ended',t:m.currentTime,d:m.duration});});
m.addEventListener('error',function(){send({type:'error'});});
setInterval(function(){send({type:'tick',t:m.currentTime||0,d:m.duration||0,playing:!m.paused});},5000);
})();</script></body></html>`,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kind, url],
  );
  return (
    <WebView
      originWhitelist={['*']}
      source={{html}}
      style={{height, backgroundColor: kind === 'video' ? '#000' : 'transparent'}}
      allowsInlineMediaPlayback
      allowsFullscreenVideo
      mediaPlaybackRequiresUserAction={false}
      scrollEnabled={false}
      onMessage={e => {
        try {
          onEvent(JSON.parse(e.nativeEvent.data));
        } catch (err) {
          // ignore
        }
      }}
    />
  );
};
