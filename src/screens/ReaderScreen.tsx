import * as FileSystem from 'expo-file-system/legacy';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, LayoutChangeEvent, Platform, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Header } from '../components/Header';
import { PageControls } from '../components/PageControls';
import { usePdfSettings } from '../hooks/usePdfSettings';
import { usePdfStore } from '../store/usePdfStore';

// Split full base64 into chunks sent via postMessage — keeps bridge messages small
const SEND_CHUNK = 2 * 1024 * 1024; // 2MB per postMessage

interface ThemeColors {
  background: string;
  surface: string;
  onSurface: string;
  placeholder: string;
}

function buildViewerHtml(colors: ThemeColors, topPad: number, bottomPad: number): string {
  const isDark = colors.background === '#1a1a1a';
  const textColor = isDark ? '#ffffff' : colors.onSurface;
  const bgColor = colors.background;
  const surfaceColor = colors.surface;
  
  return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=5,user-scalable=yes">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html{width:100%;height:100%;background:${bgColor};overflow-x:hidden;color:${textColor};font-family:system-ui,-apple-system,sans-serif}
body{width:100%;min-height:100%;background:${bgColor};color:${textColor}}
#loader-container{position:fixed;top:0;left:0;right:0;bottom:0;background:${bgColor};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;z-index:1000}
#viewer{display:flex;flex-direction:column;align-items:center;padding-top:${topPad}px;padding-bottom:${bottomPad}px;gap:10px;background:${bgColor};min-height:100vh}
.loader{width:50px;height:50px;border:4px solid ${isDark ? '#555' : '#ccc'};border-top-color:${isDark ? '#fff' : '#333'};border-radius:50%;animation:spin 1s linear infinite}
.loader-text{font-size:16px;color:${textColor};font-weight:500}
.pc{display:block;width:100%;height:auto;box-shadow:0 2px 8px rgba(0,0,0,.15);background:white}
.ph{background:${surfaceColor};width:100%;min-height:400px;display:flex;align-items:center;justify-content:center;color:${isDark ? '#888' : colors.placeholder};flex-direction:column;gap:12px}
@keyframes spin{to{transform:rotate(360deg)}}
</style></head><body>
<div id="loader-container" class="loader-container"><div class="loader"></div><div class="loader-text">Loading PDF...</div></div>
<div id="viewer"></div>
<script>
console.log('PDF viewer script loaded');
var chunks=[],total=0,got=0,pdfDoc=null,rendered={},DPR=Math.max(window.devicePixelRatio||1,2);
var observer,rt;

function renderPage(num){
  if(!pdfDoc||rendered[num])return;
  rendered[num]=true;
  pdfDoc.getPage(num).then(function(page){
    var sc=window.innerWidth/page.getViewport({scale:1}).width;
    var vp=page.getViewport({scale:sc*DPR});
    var cv=document.createElement('canvas');
    cv.className='pc';cv.width=vp.width;cv.height=vp.height;
    cv.style.width=window.innerWidth+'px';
    cv.style.height=(vp.height/DPR)+'px';
    cv.setAttribute('data-page',num);
    var ph=document.getElementById('ph-'+num);
    if(ph){
      var ctx=cv.getContext('2d');
      ctx.fillStyle='white';
      ctx.fillRect(0,0,cv.width,cv.height);
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      page.render({canvasContext:ctx,viewport:vp}).promise.then(function(){
        ph.replaceWith(cv);
      });
    }
  });
}

function setupObserver(){
  observer=new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        var num=+entry.target.getAttribute('data-page');
        renderPage(num);
        if(num>1)renderPage(num-1);
        if(num<pdfDoc.numPages)renderPage(num+1);
      }
    });
  },{rootMargin:'400px'});
  document.querySelectorAll('.ph').forEach(function(el){observer.observe(el);});
}

function getPage(){
  var cs=document.querySelectorAll('.pc,.ph'),mid=window.innerHeight/2;
  for(var i=0;i<cs.length;i++){
    var r=cs[i].getBoundingClientRect();
    if(r.top<=mid&&r.bottom>=mid)return+cs[i].getAttribute('data-page');
  }
  return 1;
}

function initPages(){
  var v=document.getElementById('viewer');
  v.innerHTML='';
  for(var p=1;p<=pdfDoc.numPages;p++){
    var ph=document.createElement('div');
    ph.className='ph';ph.id='ph-'+p;ph.setAttribute('data-page',p);
    v.appendChild(ph);
  }
  setupObserver();
  renderPage(1);
  renderPage(2);
}

function startPdf(){
  var b64=chunks.join(''),bin=atob(b64),bytes=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  pdfjsLib.getDocument({data:bytes}).promise.then(function(pdf){
    pdfDoc=pdf;
    hideLoader();
    window.ReactNativeWebView.postMessage(JSON.stringify({type:'total',total:pdf.numPages}));
    initPages();
    window.addEventListener('resize',function(){
      clearTimeout(rt);rt=setTimeout(function(){
        rendered={};
        DPR=Math.max(window.devicePixelRatio||1,2);
        if(observer)observer.disconnect();
        initPages();
      },300);
    });
    var st;
    window.addEventListener('scroll',function(){
      clearTimeout(st);st=setTimeout(function(){
        window.ReactNativeWebView.postMessage(JSON.stringify({type:'page',page:getPage()}));
      },150);
    });
    document.addEventListener('click',function(){
      window.ReactNativeWebView.postMessage(JSON.stringify({type:'tap'}));
    });
  }).catch(function(e){window.ReactNativeWebView.postMessage(JSON.stringify({type:'error',message:'PDF error: '+e.message}));});
}

function hideLoader(){
  var loader=document.getElementById('loader-container');
  if(loader)loader.style.display='none';
}

function onMsg(e){
  var d=e.data,pipe=d.indexOf('|');
  if(pipe<0)return;
  var cmd=d.substring(0,pipe);
  if(cmd==='N'){total=parseInt(d.substring(pipe+1));got=0;chunks=new Array(total);}
  else if(cmd==='C'){
    var pipe2=d.indexOf('|',pipe+1),idx=parseInt(d.substring(pipe+1,pipe2));
    chunks[idx]=d.substring(pipe2+1);got++;
    if(got===total)startPdf();
  }
}
document.addEventListener('message',onMsg);
window.addEventListener('message',onMsg);

var s=document.createElement('script');
s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
s.async=true;
s.onload=function(){
  try{
    pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    window.ReactNativeWebView.postMessage(JSON.stringify({type:'ready'}));
  }catch(e){
    window.ReactNativeWebView.postMessage(JSON.stringify({type:'error',message:'PDF.js init: '+e.message}));
  }
};
s.onerror=function(){window.ReactNativeWebView.postMessage(JSON.stringify({type:'error',message:'Failed to load PDF.js'}));}
document.head.appendChild(s);
</script></body></html>`;
}

export function ReaderScreen() {
  const { fileId } = useLocalSearchParams<{ fileId: string }>();
  const router = useRouter();
  const decodedId = decodeURIComponent(fileId ?? '');

  const file = usePdfStore((s) => s.recentFiles.find((f) => f.id === decodedId));
  const { updatePage, updateTotalPages, isExternalOpen, setIsExternalOpen } = usePdfStore();
  const { nightMode } = usePdfSettings();
  const theme = useTheme();

  const webViewRef = useRef<WebView>(null);
  const sendingRef = useRef(false);
  const fileUriRef = useRef('');

  const handleBack = useCallback(() => {
    if (isExternalOpen) { setIsExternalOpen(false); if (Platform.OS === 'android') BackHandler.exitApp(); }
    else router.back();
  }, [isExternalOpen]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !isExternalOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { handleBack(); return true; });
    return () => sub.remove();
  }, [isExternalOpen, handleBack]);

  const [html, setHtml] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(file?.currentPage ?? 1);
  const [totalPages, setTotalPages] = useState(file?.totalPages ?? 0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [footerHeight, setFooterHeight] = useState(0);
  const [webViewKey, setWebViewKey] = useState(0);
  const uiOpacity = useRef(new Animated.Value(1)).current;
  const uiVisible = useRef(true);

  useEffect(() => { if (file?.uri) fileUriRef.current = file.uri; }, [file?.uri]);

  useEffect(() => {
    if (headerHeight === 0 || footerHeight === 0) return;
    const colors: ThemeColors = {
      background: nightMode ? '#1a1a1a' : '#ffffff',
      surface: nightMode ? '#1e1e1e' : '#f5f5f5',
      onSurface: nightMode ? '#ffffff' : '#000000',
      placeholder: nightMode ? '#888888' : '#999999',
    };
    const newHtml = buildViewerHtml(colors, headerHeight, footerHeight);
    setHtml(newHtml);
    setWebViewKey(prev => prev + 1);
  }, [nightMode, headerHeight, footerHeight, theme.colors]);

  const sendFile = useCallback(async () => {
    const uri = fileUriRef.current;
    if (!uri || sendingRef.current) return;
    sendingRef.current = true;
    setLoadError(null);

    try {
      // Read the entire file as base64, but handle large files with reduced base64 chunk size
      const fullB64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // For large base64 strings, split into smaller chunks (1MB instead of 2MB)
      const CHUNK_SIZE = 1 * 1024 * 1024; // 1MB per postMessage
      const totalChunks = Math.ceil(fullB64.length / CHUNK_SIZE);
      
      webViewRef.current?.postMessage(`N|${totalChunks}`);

      for (let i = 0; i < totalChunks; i++) {
        const chunk = fullB64.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        webViewRef.current?.postMessage(`C|${i}|${chunk}`);
        
        // Add delays to prevent memory buildup
        if (i % 3 === 0) {
          await new Promise(r => setTimeout(r, 100));
        }
      }
    } catch (e) {
      console.error('File read error:', e);
      const errorMsg = String(e);
      if (errorMsg.includes('OutOfMemory') || errorMsg.includes('outofmemory')) {
        setLoadError('File too large. Try closing other apps and retry.');
      } else {
        setLoadError(`Failed to load file: ${errorMsg}`);
      }
    } finally {
      sendingRef.current = false;
    }
  }, []);

  const onHeaderLayout = useCallback((e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height; if (h > 0) setHeaderHeight(h);
  }, []);

  const onFooterLayout = useCallback((e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height; if (h > 0) setFooterHeight(h);
  }, []);

  const handleMessage = useCallback((event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'ready') {
        sendFile();
      } else if (msg.type === 'total') {
        setTotalPages(msg.total);
        updateTotalPages(decodedId, msg.total);
      } else if (msg.type === 'page') {
        setCurrentPage(msg.page); updatePage(decodedId, msg.page);
      } else if (msg.type === 'tap') {
        uiVisible.current = !uiVisible.current;
        Animated.timing(uiOpacity, { toValue: uiVisible.current ? 1 : 0, duration: 180, useNativeDriver: true }).start();
      } else if (msg.type === 'error') {
        setLoadError(msg.message);
      }
    } catch {}
  }, [decodedId, sendFile]);

  if (!file) return <View style={styles.center}><Text>File not found.</Text></View>;
  if (loadError) return <View style={styles.center}><Text style={styles.errorText}>{loadError}</Text></View>;

  return (
    <View style={[styles.container, nightMode && styles.nightBg]}>
      {html && (
        <WebView
          key={webViewKey}
          ref={webViewRef}
          source={{ html, baseUrl: 'https://cdnjs.cloudflare.com' }}
          style={StyleSheet.absoluteFill}
          onMessage={handleMessage}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={['*']}
          mixedContentMode="always"
          allowUniversalAccessFromFileURLs
          allowFileAccessFromFileURLs
          scalesPageToFit={false}
          cacheEnabled
        />
      )}

      <Animated.View style={[styles.headerOverlay, { opacity: uiOpacity }]} onLayout={onHeaderLayout} pointerEvents="box-none">
        <Header title={file.name} canGoBack onBack={handleBack} />
      </Animated.View>

      <Animated.View style={[styles.footerOverlay, { opacity: uiOpacity }]} onLayout={onFooterLayout} pointerEvents="box-none">
        <View style={[styles.footerContent, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.outline }]}>
          <PageControls
            current={currentPage} total={totalPages}
            onPrev={() => { const p = Math.max(1, currentPage - 1); setCurrentPage(p); updatePage(decodedId, p); }}
            onNext={() => { const p = Math.min(totalPages, currentPage + 1); setCurrentPage(p); updatePage(decodedId, p); }}
          />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  nightBg: { backgroundColor: '#1a1a1a' },
  errorText: { textAlign: 'center', color: 'red', lineHeight: 22, padding: 24 },
  headerOverlay: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  footerOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 10 },
  footerContent: { borderTopWidth: 1, paddingVertical: 4 },
});
