// Gölge ağacın biçemi. adoptedStyleSheets sayfanın CSP'sine takılmaz; sayfanın biçemi de buraya işlemez.
const TEKTIK_STIL = `
:host{all:initial!important;position:fixed!important;right:18px!important;bottom:18px!important;z-index:2147483647!important;display:block!important;color-scheme:light!important}
:host([data-yan=sol]){right:auto!important;left:18px!important}
@media print{:host{display:none!important}}
*{box-sizing:border-box}
[hidden]{display:none!important}
#w{font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1d2433;text-align:left}
button,input{font:inherit;color:inherit}
button{cursor:pointer;min-height:32px;border-radius:6px;border:1px solid #757d90;background:#fff;padding:4px 10px}
#tektik-panel:focus,#tektik-durum:focus{outline:none}
:focus-visible{outline:3px solid #1a5fb4;outline-offset:2px}
h2,p,ul{margin:0}
h2{flex:1;font-size:15px}
a{color:#8b1e2d}
#tektik-fab{display:block;margin-left:auto;background:#8b1e2d;color:#fff;border:2px solid #fff;border-radius:24px;min-height:44px;padding:8px 16px;font-weight:600;box-shadow:0 4px 14px #0004}
:host([data-yan=sol]) #tektik-fab{margin:0 auto 0 0}
#tektik-panel{position:absolute;right:0;bottom:54px;width:min(380px,calc(100vw - 36px));max-height:min(620px,calc(100vh - 90px));overflow:auto;display:flex;flex-direction:column;gap:8px;background:#fff;border:1px solid #757d90;border-radius:10px;padding:12px;box-shadow:0 10px 30px #0003}
:host([data-yan=sol]) #tektik-panel{right:auto;left:0}
.bas{display:flex;align-items:center;gap:4px}
.bas button{border-color:transparent;min-width:32px}
.bolum{display:flex;flex-direction:column;gap:8px;min-height:0}
#tektik-secim{flex:1 1 auto}
#tektik-dosya{font-weight:600;overflow-wrap:anywhere}
.not{color:#5b6475;font-size:12px}
label{display:flex;gap:8px;align-items:flex-start;padding:6px 2px;min-height:32px;cursor:pointer}
input[type=checkbox]{width:16px;height:16px;margin:2px 0 0;flex:none;accent-color:#8b1e2d}
input[type=search]{width:100%;padding:6px 8px;border:1px solid #757d90;border-radius:6px;background:#fff}
#tektik-liste{list-style:none;padding:0;overflow:auto;flex:1 1 auto;min-height:96px;border:solid #d9dde5;border-width:1px 0}
#tektik-liste li+li{border-top:1px solid #eee}
#tektik-liste span{overflow-wrap:anywhere}
.ana{background:#8b1e2d;color:#fff;border-color:#8b1e2d;font-weight:600;min-height:40px}
.ana[aria-disabled=true]{background:#6b7280;border-color:#6b7280;cursor:default}
progress{width:100%;accent-color:#8b1e2d}
.eylem{display:flex;gap:8px;flex-wrap:wrap}
.uyari{border-left:4px solid #b3261e;padding-left:8px}
#tektik-sonuc p{overflow-wrap:anywhere}
#tektik-sonuc.tamam #tektik-durum{border-left:4px solid #1b7f3b;padding-left:8px}
#tektik-sonuc:not(.tamam) #tektik-durum{border-left:4px solid #b3261e;padding-left:8px}
#tektik-durum p+p{margin-top:4px}
#tektik-durum p:first-child{font-weight:600}
.gizli{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (max-height:420px){#tektik-panel{max-height:calc(100vh - 80px)}#tektik-liste{overflow:visible;flex:none}}
@media (forced-colors:active){#tektik-fab,.ana{border:2px solid ButtonText}.uyari,#tektik-durum{border-left-color:CanvasText}}
`;
