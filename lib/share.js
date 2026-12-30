// Paylaş düğmeleri için satır içi stil ve betik (ayrı dosyaya bağlı değil).
export const SHARE_CSS = `<style>
.prow{display:flex;gap:10px 14px;align-items:center;flex-wrap:wrap;margin-top:16px;padding:14px 24px 18px;border-top:1px solid var(--line,#d7e4dd)}
.post>.prow{margin-left:0;margin-right:0}
.plink{font-weight:700;color:var(--accent,#0d5c43);text-decoration:none;white-space:nowrap}.plink:hover{text-decoration:underline}
.pshr{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-left:auto}
.pshr small{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#5a6b62);margin-right:2px}
.pshr a,.pshr button,.plinks a,.plinks button{font:600 13px/1 Inter,system-ui,sans-serif;padding:8px 12px;border:1px solid var(--line,#cfe0d6);border-radius:999px;background:var(--surface,#fff);color:var(--accent,#0d5c43);cursor:pointer;text-decoration:none;display:inline-block}
.pshr a:hover,.pshr button:hover,.plinks a:hover,.plinks button:hover{background:var(--soft,#eaf2ed);border-color:var(--accent,#0d5c43)}
.plinks{display:flex;gap:8px;flex-wrap:wrap}.plinks a,.plinks button{font-size:14px;padding:10px 14px}
.postpage{max-width:760px;margin:0 auto;padding:32px 20px 24px}
.crumbs{font-size:14px;color:var(--muted,#5a6b62);margin-bottom:16px;overflow-wrap:anywhere}.crumbs a{color:var(--accent,#0d5c43)}
.postpage .meta{color:var(--muted,#5a6b62);font-size:14px;margin-bottom:8px}
.pvid{margin:24px 0;text-align:center}.pvid video{width:100%;max-width:360px;max-height:70vh;border-radius:16px;background:#000}
.pbody{font-size:18px;line-height:1.7}.pbody p{margin:0 0 1em}
.pshare-box,.pcta{margin:32px 0;padding:20px;border:1px solid var(--line,#d7e4dd);border-radius:16px;background:var(--surface,#f3f8f5)}
.pshare-box h2,.pcta h2{font-size:20px;margin:0 0 12px}.pcta p{margin:0 0 14px}
.pmsg,.pm{min-height:1.2em;margin:8px 0 0;font-size:13px;color:var(--accent,#0d5c43)}
.prel{font-size:20px;margin:32px 0 8px}.prelist{list-style:none;padding:0;margin:0;display:grid;gap:12px}
.prelist a{font-weight:600;color:var(--accent,#0d5c43)}.prelist span{display:block;color:var(--muted,#5a6b62);font-size:15px}
@media(max-width:560px){.pshr{margin-left:0}}
</style>`;
export const SHARE_JS = `<script>(function(){function done(b){var t=b.getAttribute("data-copied")||"OK",o=b.getAttribute("data-label")||b.textContent;b.setAttribute("data-label",o);b.textContent=t;setTimeout(function(){b.textContent=o},2000)}
function cp(u,b){if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(function(){done(b)},function(){window.prompt("",u)})}else{var i=document.createElement("input");i.value=u;document.body.appendChild(i);i.select();try{document.execCommand("copy");done(b)}catch(e){window.prompt("",u)}i.remove()}}
document.addEventListener("click",function(e){var b=e.target.closest("[data-copy]");if(b){e.preventDefault();cp(b.getAttribute("data-url"),b);return}
b=e.target.closest("[data-native]");if(b&&navigator.share){e.preventDefault();navigator.share({title:b.getAttribute("data-title"),url:b.getAttribute("data-url")}).catch(function(){})}});
document.querySelectorAll("[data-native]").forEach(function(b){if(navigator.share)b.hidden=false})})();</script>`;
