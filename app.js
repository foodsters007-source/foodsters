/* QR Code Generator for JavaScript — Copyright (c) 2009 Kazuhiko Arase — MIT licence. Used to draw the UPI payment QR. */
// Copyright (c) 2009 Kazuhiko Arase
// Licensed under the MIT license:
var qrcode=function(){var t=function(t,r){var e=t,n=g[r],o=null,i=0,a=null,u=[],f={},c=function(t,r){o=function(t){for(var r=new Array(t),e=0;e<t;e+=1){r[e]=new Array(t);for(var n=0;n<t;n+=1)r[e][n]=null}return r}(i=4*e+17),l(0,0),l(i-7,0),l(0,i-7),s(),h(),d(t,r),e>=7&&v(t),null==a&&(a=p(e,n,u)),w(a,r)},l=function(t,r){for(var e=-1;e<=7;e+=1)if(!(t+e<=-1||i<=t+e))for(var n=-1;n<=7;n+=1)r+n<=-1||i<=r+n||(o[t+e][r+n]=0<=e&&e<=6&&(0==n||6==n)||0<=n&&n<=6&&(0==e||6==e)||2<=e&&e<=4&&2<=n&&n<=4)},h=function(){for(var t=8;t<i-8;t+=1)null==o[t][6]&&(o[t][6]=t%2==0);for(var r=8;r<i-8;r+=1)null==o[6][r]&&(o[6][r]=r%2==0)},s=function(){for(var t=B.getPatternPosition(e),r=0;r<t.length;r+=1)for(var n=0;n<t.length;n+=1){var i=t[r],a=t[n];if(null==o[i][a])for(var u=-2;u<=2;u+=1)for(var f=-2;f<=2;f+=1)o[i+u][a+f]=-2==u||2==u||-2==f||2==f||0==u&&0==f}},v=function(t){for(var r=B.getBCHTypeNumber(e),n=0;n<18;n+=1){var a=!t&&1==(r>>n&1);o[Math.floor(n/3)][n%3+i-8-3]=a}for(n=0;n<18;n+=1){a=!t&&1==(r>>n&1);o[n%3+i-8-3][Math.floor(n/3)]=a}},d=function(t,r){for(var e=n<<3|r,a=B.getBCHTypeInfo(e),u=0;u<15;u+=1){var f=!t&&1==(a>>u&1);u<6?o[u][8]=f:u<8?o[u+1][8]=f:o[i-15+u][8]=f}for(u=0;u<15;u+=1){f=!t&&1==(a>>u&1);u<8?o[8][i-u-1]=f:u<9?o[8][15-u-1+1]=f:o[8][15-u-1]=f}o[i-8][8]=!t},w=function(t,r){for(var e=-1,n=i-1,a=7,u=0,f=B.getMaskFunction(r),c=i-1;c>0;c-=2)for(6==c&&(c-=1);;){for(var g=0;g<2;g+=1)if(null==o[n][c-g]){var l=!1;u<t.length&&(l=1==(t[u]>>>a&1)),f(n,c-g)&&(l=!l),o[n][c-g]=l,-1==(a-=1)&&(u+=1,a=7)}if((n+=e)<0||i<=n){n-=e,e=-e;break}}},p=function(t,r,e){for(var n=A.getRSBlocks(t,r),o=b(),i=0;i<e.length;i+=1){var a=e[i];o.put(a.getMode(),4),o.put(a.getLength(),B.getLengthInBits(a.getMode(),t)),a.write(o)}var u=0;for(i=0;i<n.length;i+=1)u+=n[i].dataCount;if(o.getLengthInBits()>8*u)throw"code length overflow. ("+o.getLengthInBits()+">"+8*u+")";for(o.getLengthInBits()+4<=8*u&&o.put(0,4);o.getLengthInBits()%8!=0;)o.putBit(!1);for(;!(o.getLengthInBits()>=8*u||(o.put(236,8),o.getLengthInBits()>=8*u));)o.put(17,8);return function(t,r){for(var e=0,n=0,o=0,i=new Array(r.length),a=new Array(r.length),u=0;u<r.length;u+=1){var f=r[u].dataCount,c=r[u].totalCount-f;n=Math.max(n,f),o=Math.max(o,c),i[u]=new Array(f);for(var g=0;g<i[u].length;g+=1)i[u][g]=255&t.getBuffer()[g+e];e+=f;var l=B.getErrorCorrectPolynomial(c),h=k(i[u],l.getLength()-1).mod(l);for(a[u]=new Array(l.getLength()-1),g=0;g<a[u].length;g+=1){var s=g+h.getLength()-a[u].length;a[u][g]=s>=0?h.getAt(s):0}}var v=0;for(g=0;g<r.length;g+=1)v+=r[g].totalCount;var d=new Array(v),w=0;for(g=0;g<n;g+=1)for(u=0;u<r.length;u+=1)g<i[u].length&&(d[w]=i[u][g],w+=1);for(g=0;g<o;g+=1)for(u=0;u<r.length;u+=1)g<a[u].length&&(d[w]=a[u][g],w+=1);return d}(o,n)};f.addData=function(t,r){var e=null;switch(r=r||"Byte"){case"Numeric":e=M(t);break;case"Alphanumeric":e=x(t);break;case"Byte":e=m(t);break;case"Kanji":e=L(t);break;default:throw"mode:"+r}u.push(e),a=null},f.isDark=function(t,r){if(t<0||i<=t||r<0||i<=r)throw t+","+r;return o[t][r]},f.getModuleCount=function(){return i},f.make=function(){if(e<1){for(var t=1;t<40;t++){for(var r=A.getRSBlocks(t,n),o=b(),i=0;i<u.length;i++){var a=u[i];o.put(a.getMode(),4),o.put(a.getLength(),B.getLengthInBits(a.getMode(),t)),a.write(o)}var g=0;for(i=0;i<r.length;i++)g+=r[i].dataCount;if(o.getLengthInBits()<=8*g)break}e=t}c(!1,function(){for(var t=0,r=0,e=0;e<8;e+=1){c(!0,e);var n=B.getLostPoint(f);(0==e||t>n)&&(t=n,r=e)}return r}())},f.createTableTag=function(t,r){t=t||2;var e="";e+='<table style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: "+(r=void 0===r?4*t:r)+"px;",e+='">',e+="<tbody>";for(var n=0;n<f.getModuleCount();n+=1){e+="<tr>";for(var o=0;o<f.getModuleCount();o+=1)e+='<td style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: 0px;",e+=" width: "+t+"px;",e+=" height: "+t+"px;",e+=" background-color: ",e+=f.isDark(n,o)?"#000000":"#ffffff",e+=";",e+='"/>';e+="</tr>"}return e+="</tbody>",e+="</table>"},f.createSvgTag=function(t,r,e,n){var o={};"object"==typeof arguments[0]&&(t=(o=arguments[0]).cellSize,r=o.margin,e=o.alt,n=o.title),t=t||2,r=void 0===r?4*t:r,(e="string"==typeof e?{text:e}:e||{}).text=e.text||null,e.id=e.text?e.id||"qrcode-description":null,(n="string"==typeof n?{text:n}:n||{}).text=n.text||null,n.id=n.text?n.id||"qrcode-title":null;var i,a,u,c,g=f.getModuleCount()*t+2*r,l="";for(c="l"+t+",0 0,"+t+" -"+t+",0 0,-"+t+"z ",l+='<svg version="1.1" xmlns="http://www.w3.org/2000/svg"',l+=o.scalable?"":' width="'+g+'px" height="'+g+'px"',l+=' viewBox="0 0 '+g+" "+g+'" ',l+=' preserveAspectRatio="xMinYMin meet"',l+=n.text||e.text?' role="img" aria-labelledby="'+y([n.id,e.id].join(" ").trim())+'"':"",l+=">",l+=n.text?'<title id="'+y(n.id)+'">'+y(n.text)+"</title>":"",l+=e.text?'<description id="'+y(e.id)+'">'+y(e.text)+"</description>":"",l+='<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>',l+='<path d="',a=0;a<f.getModuleCount();a+=1)for(u=a*t+r,i=0;i<f.getModuleCount();i+=1)f.isDark(a,i)&&(l+="M"+(i*t+r)+","+u+c);return l+='" stroke="transparent" fill="black"/>',l+="</svg>"},f.createDataURL=function(t,r){t=t||2,r=void 0===r?4*t:r;var e=f.getModuleCount()*t+2*r,n=r,o=e-r;return I(e,e,function(r,e){if(n<=r&&r<o&&n<=e&&e<o){var i=Math.floor((r-n)/t),a=Math.floor((e-n)/t);return f.isDark(a,i)?0:1}return 1})},f.createImgTag=function(t,r,e){t=t||2,r=void 0===r?4*t:r;var n=f.getModuleCount()*t+2*r,o="";return o+="<img",o+=' src="',o+=f.createDataURL(t,r),o+='"',o+=' width="',o+=n,o+='"',o+=' height="',o+=n,o+='"',e&&(o+=' alt="',o+=y(e),o+='"'),o+="/>"};var y=function(t){for(var r="",e=0;e<t.length;e+=1){var n=t.charAt(e);switch(n){case"<":r+="&lt;";break;case">":r+="&gt;";break;case"&":r+="&amp;";break;case'"':r+="&quot;";break;default:r+=n}}return r};return f.createASCII=function(t,r){if((t=t||1)<2)return function(t){t=void 0===t?2:t;var r,e,n,o,i,a=1*f.getModuleCount()+2*t,u=t,c=a-t,g={"██":"█","█ ":"▀"," █":"▄","  ":" "},l={"██":"▀","█ ":"▀"," █":" ","  ":" "},h="";for(r=0;r<a;r+=2){for(n=Math.floor((r-u)/1),o=Math.floor((r+1-u)/1),e=0;e<a;e+=1)i="█",u<=e&&e<c&&u<=r&&r<c&&f.isDark(n,Math.floor((e-u)/1))&&(i=" "),u<=e&&e<c&&u<=r+1&&r+1<c&&f.isDark(o,Math.floor((e-u)/1))?i+=" ":i+="█",h+=t<1&&r+1>=c?l[i]:g[i];h+="\n"}return a%2&&t>0?h.substring(0,h.length-a-1)+Array(a+1).join("▀"):h.substring(0,h.length-1)}(r);t-=1,r=void 0===r?2*t:r;var e,n,o,i,a=f.getModuleCount()*t+2*r,u=r,c=a-r,g=Array(t+1).join("██"),l=Array(t+1).join("  "),h="",s="";for(e=0;e<a;e+=1){for(o=Math.floor((e-u)/t),s="",n=0;n<a;n+=1)i=1,u<=n&&n<c&&u<=e&&e<c&&f.isDark(o,Math.floor((n-u)/t))&&(i=0),s+=i?g:l;for(o=0;o<t;o+=1)h+=s+"\n"}return h.substring(0,h.length-1)},f.renderTo2dContext=function(t,r){r=r||2;for(var e=f.getModuleCount(),n=0;n<e;n++)for(var o=0;o<e;o++)t.fillStyle=f.isDark(n,o)?"black":"white",t.fillRect(o*r,n*r,r,r)},f};t.stringToBytes=(t.stringToBytesFuncs={default:function(t){for(var r=[],e=0;e<t.length;e+=1){var n=t.charCodeAt(e);r.push(255&n)}return r}}).default,t.createStringToBytes=function(t,r){var e=function(){for(var e=S(t),n=function(){var t=e.read();if(-1==t)throw"eof";return t},o=0,i={};;){var a=e.read();if(-1==a)break;var u=n(),f=n()<<8|n();i[String.fromCharCode(a<<8|u)]=f,o+=1}if(o!=r)throw o+" != "+r;return i}(),n="?".charCodeAt(0);return function(t){for(var r=[],o=0;o<t.length;o+=1){var i=t.charCodeAt(o);if(i<128)r.push(i);else{var a=e[t.charAt(o)];"number"==typeof a?(255&a)==a?r.push(a):(r.push(a>>>8),r.push(255&a)):r.push(n)}}return r}};var r,e,n,o,i,a=1,u=2,f=4,c=8,g={L:1,M:0,Q:3,H:2},l=0,h=1,s=2,v=3,d=4,w=5,p=6,y=7,B=(r=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],e=1335,n=7973,i=function(t){for(var r=0;0!=t;)r+=1,t>>>=1;return r},(o={}).getBCHTypeInfo=function(t){for(var r=t<<10;i(r)-i(e)>=0;)r^=e<<i(r)-i(e);return 21522^(t<<10|r)},o.getBCHTypeNumber=function(t){for(var r=t<<12;i(r)-i(n)>=0;)r^=n<<i(r)-i(n);return t<<12|r},o.getPatternPosition=function(t){return r[t-1]},o.getMaskFunction=function(t){switch(t){case l:return function(t,r){return(t+r)%2==0};case h:return function(t,r){return t%2==0};case s:return function(t,r){return r%3==0};case v:return function(t,r){return(t+r)%3==0};case d:return function(t,r){return(Math.floor(t/2)+Math.floor(r/3))%2==0};case w:return function(t,r){return t*r%2+t*r%3==0};case p:return function(t,r){return(t*r%2+t*r%3)%2==0};case y:return function(t,r){return(t*r%3+(t+r)%2)%2==0};default:throw"bad maskPattern:"+t}},o.getErrorCorrectPolynomial=function(t){for(var r=k([1],0),e=0;e<t;e+=1)r=r.multiply(k([1,C.gexp(e)],0));return r},o.getLengthInBits=function(t,r){if(1<=r&&r<10)switch(t){case a:return 10;case u:return 9;case f:case c:return 8;default:throw"mode:"+t}else if(r<27)switch(t){case a:return 12;case u:return 11;case f:return 16;case c:return 10;default:throw"mode:"+t}else{if(!(r<41))throw"type:"+r;switch(t){case a:return 14;case u:return 13;case f:return 16;case c:return 12;default:throw"mode:"+t}}},o.getLostPoint=function(t){for(var r=t.getModuleCount(),e=0,n=0;n<r;n+=1)for(var o=0;o<r;o+=1){for(var i=0,a=t.isDark(n,o),u=-1;u<=1;u+=1)if(!(n+u<0||r<=n+u))for(var f=-1;f<=1;f+=1)o+f<0||r<=o+f||0==u&&0==f||a==t.isDark(n+u,o+f)&&(i+=1);i>5&&(e+=3+i-5)}for(n=0;n<r-1;n+=1)for(o=0;o<r-1;o+=1){var c=0;t.isDark(n,o)&&(c+=1),t.isDark(n+1,o)&&(c+=1),t.isDark(n,o+1)&&(c+=1),t.isDark(n+1,o+1)&&(c+=1),0!=c&&4!=c||(e+=3)}for(n=0;n<r;n+=1)for(o=0;o<r-6;o+=1)t.isDark(n,o)&&!t.isDark(n,o+1)&&t.isDark(n,o+2)&&t.isDark(n,o+3)&&t.isDark(n,o+4)&&!t.isDark(n,o+5)&&t.isDark(n,o+6)&&(e+=40);for(o=0;o<r;o+=1)for(n=0;n<r-6;n+=1)t.isDark(n,o)&&!t.isDark(n+1,o)&&t.isDark(n+2,o)&&t.isDark(n+3,o)&&t.isDark(n+4,o)&&!t.isDark(n+5,o)&&t.isDark(n+6,o)&&(e+=40);var g=0;for(o=0;o<r;o+=1)for(n=0;n<r;n+=1)t.isDark(n,o)&&(g+=1);return e+=Math.abs(100*g/r/r-50)/5*10},o),C=function(){for(var t=new Array(256),r=new Array(256),e=0;e<8;e+=1)t[e]=1<<e;for(e=8;e<256;e+=1)t[e]=t[e-4]^t[e-5]^t[e-6]^t[e-8];for(e=0;e<255;e+=1)r[t[e]]=e;var n={glog:function(t){if(t<1)throw"glog("+t+")";return r[t]},gexp:function(r){for(;r<0;)r+=255;for(;r>=256;)r-=255;return t[r]}};return n}();function k(t,r){if(void 0===t.length)throw t.length+"/"+r;var e=function(){for(var e=0;e<t.length&&0==t[e];)e+=1;for(var n=new Array(t.length-e+r),o=0;o<t.length-e;o+=1)n[o]=t[o+e];return n}(),n={getAt:function(t){return e[t]},getLength:function(){return e.length},multiply:function(t){for(var r=new Array(n.getLength()+t.getLength()-1),e=0;e<n.getLength();e+=1)for(var o=0;o<t.getLength();o+=1)r[e+o]^=C.gexp(C.glog(n.getAt(e))+C.glog(t.getAt(o)));return k(r,0)},mod:function(t){if(n.getLength()-t.getLength()<0)return n;for(var r=C.glog(n.getAt(0))-C.glog(t.getAt(0)),e=new Array(n.getLength()),o=0;o<n.getLength();o+=1)e[o]=n.getAt(o);for(o=0;o<t.getLength();o+=1)e[o]^=C.gexp(C.glog(t.getAt(o))+r);return k(e,0).mod(t)}};return n}var A=function(){var t=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],r=function(t,r){var e={};return e.totalCount=t,e.dataCount=r,e},e={};return e.getRSBlocks=function(e,n){var o=function(r,e){switch(e){case g.L:return t[4*(r-1)+0];case g.M:return t[4*(r-1)+1];case g.Q:return t[4*(r-1)+2];case g.H:return t[4*(r-1)+3];default:return}}(e,n);if(void 0===o)throw"bad rs block @ typeNumber:"+e+"/errorCorrectionLevel:"+n;for(var i=o.length/3,a=[],u=0;u<i;u+=1)for(var f=o[3*u+0],c=o[3*u+1],l=o[3*u+2],h=0;h<f;h+=1)a.push(r(c,l));return a},e}(),b=function(){var t=[],r=0,e={getBuffer:function(){return t},getAt:function(r){var e=Math.floor(r/8);return 1==(t[e]>>>7-r%8&1)},put:function(t,r){for(var n=0;n<r;n+=1)e.putBit(1==(t>>>r-n-1&1))},getLengthInBits:function(){return r},putBit:function(e){var n=Math.floor(r/8);t.length<=n&&t.push(0),e&&(t[n]|=128>>>r%8),r+=1}};return e},M=function(t){var r=a,e=t,n={getMode:function(){return r},getLength:function(t){return e.length},write:function(t){for(var r=e,n=0;n+2<r.length;)t.put(o(r.substring(n,n+3)),10),n+=3;n<r.length&&(r.length-n==1?t.put(o(r.substring(n,n+1)),4):r.length-n==2&&t.put(o(r.substring(n,n+2)),7))}},o=function(t){for(var r=0,e=0;e<t.length;e+=1)r=10*r+i(t.charAt(e));return r},i=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-"0".charCodeAt(0);throw"illegal char :"+t};return n},x=function(t){var r=u,e=t,n={getMode:function(){return r},getLength:function(t){return e.length},write:function(t){for(var r=e,n=0;n+1<r.length;)t.put(45*o(r.charAt(n))+o(r.charAt(n+1)),11),n+=2;n<r.length&&t.put(o(r.charAt(n)),6)}},o=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-"0".charCodeAt(0);if("A"<=t&&t<="Z")return t.charCodeAt(0)-"A".charCodeAt(0)+10;switch(t){case" ":return 36;case"$":return 37;case"%":return 38;case"*":return 39;case"+":return 40;case"-":return 41;case".":return 42;case"/":return 43;case":":return 44;default:throw"illegal char :"+t}};return n},m=function(r){var e=f,n=t.stringToBytes(r),o={getMode:function(){return e},getLength:function(t){return n.length},write:function(t){for(var r=0;r<n.length;r+=1)t.put(n[r],8)}};return o},L=function(r){var e=c,n=t.stringToBytesFuncs.SJIS;if(!n)throw"sjis not supported.";!function(){var t=n("友");if(2!=t.length||38726!=(t[0]<<8|t[1]))throw"sjis not supported."}();var o=n(r),i={getMode:function(){return e},getLength:function(t){return~~(o.length/2)},write:function(t){for(var r=o,e=0;e+1<r.length;){var n=(255&r[e])<<8|255&r[e+1];if(33088<=n&&n<=40956)n-=33088;else{if(!(57408<=n&&n<=60351))throw"illegal char at "+(e+1)+"/"+n;n-=49472}n=192*(n>>>8&255)+(255&n),t.put(n,13),e+=2}if(e<r.length)throw"illegal char at "+(e+1)}};return i},D=function(){var t=[],r={writeByte:function(r){t.push(255&r)},writeShort:function(t){r.writeByte(t),r.writeByte(t>>>8)},writeBytes:function(t,e,n){e=e||0,n=n||t.length;for(var o=0;o<n;o+=1)r.writeByte(t[o+e])},writeString:function(t){for(var e=0;e<t.length;e+=1)r.writeByte(t.charCodeAt(e))},toByteArray:function(){return t},toString:function(){var r="";r+="[";for(var e=0;e<t.length;e+=1)e>0&&(r+=","),r+=t[e];return r+="]"}};return r},S=function(t){var r=t,e=0,n=0,o=0,i={read:function(){for(;o<8;){if(e>=r.length){if(0==o)return-1;throw"unexpected end of file./"+o}var t=r.charAt(e);if(e+=1,"="==t)return o=0,-1;t.match(/^\s$/)||(n=n<<6|a(t.charCodeAt(0)),o+=6)}var i=n>>>o-8&255;return o-=8,i}},a=function(t){if(65<=t&&t<=90)return t-65;if(97<=t&&t<=122)return t-97+26;if(48<=t&&t<=57)return t-48+52;if(43==t)return 62;if(47==t)return 63;throw"c:"+t};return i},I=function(t,r,e){for(var n=function(t,r){var e=t,n=r,o=new Array(t*r),i={setPixel:function(t,r,n){o[r*e+t]=n},write:function(t){t.writeString("GIF87a"),t.writeShort(e),t.writeShort(n),t.writeByte(128),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(255),t.writeByte(255),t.writeByte(255),t.writeString(","),t.writeShort(0),t.writeShort(0),t.writeShort(e),t.writeShort(n),t.writeByte(0);var r=a(2);t.writeByte(2);for(var o=0;r.length-o>255;)t.writeByte(255),t.writeBytes(r,o,255),o+=255;t.writeByte(r.length-o),t.writeBytes(r,o,r.length-o),t.writeByte(0),t.writeString(";")}},a=function(t){for(var r=1<<t,e=1+(1<<t),n=t+1,i=u(),a=0;a<r;a+=1)i.add(String.fromCharCode(a));i.add(String.fromCharCode(r)),i.add(String.fromCharCode(e));var f,c,g,l=D(),h=(f=l,c=0,g=0,{write:function(t,r){if(t>>>r!=0)throw"length over";for(;c+r>=8;)f.writeByte(255&(t<<c|g)),r-=8-c,t>>>=8-c,g=0,c=0;g|=t<<c,c+=r},flush:function(){c>0&&f.writeByte(g)}});h.write(r,n);var s=0,v=String.fromCharCode(o[s]);for(s+=1;s<o.length;){var d=String.fromCharCode(o[s]);s+=1,i.contains(v+d)?v+=d:(h.write(i.indexOf(v),n),i.size()<4095&&(i.size()==1<<n&&(n+=1),i.add(v+d)),v=d)}return h.write(i.indexOf(v),n),h.write(e,n),h.flush(),l.toByteArray()},u=function(){var t={},r=0,e={add:function(n){if(e.contains(n))throw"dup key:"+n;t[n]=r,r+=1},size:function(){return r},indexOf:function(r){return t[r]},contains:function(r){return void 0!==t[r]}};return e};return i}(t,r),o=0;o<r;o+=1)for(var i=0;i<t;i+=1)n.setPixel(i,o,e(i,o));var a=D();n.write(a);for(var u=function(){var t=0,r=0,e=0,n="",o={},i=function(t){n+=String.fromCharCode(a(63&t))},a=function(t){if(t<0);else{if(t<26)return 65+t;if(t<52)return t-26+97;if(t<62)return t-52+48;if(62==t)return 43;if(63==t)return 47}throw"n:"+t};return o.writeByte=function(n){for(t=t<<8|255&n,r+=8,e+=1;r>=6;)i(t>>>r-6),r-=6},o.flush=function(){if(r>0&&(i(t<<6-r),t=0,r=0),e%3!=0)for(var o=3-e%3,a=0;a<o;a+=1)n+="="},o.toString=function(){return n},o}(),f=a.toByteArray(),c=0;c<f.length;c+=1)u.writeByte(f[c]);return u.flush(),"data:image/gif;base64,"+u};return t}();qrcode.stringToBytesFuncs["UTF-8"]=function(t){return function(t){for(var r=[],e=0;e<t.length;e++){var n=t.charCodeAt(e);n<128?r.push(n):n<2048?r.push(192|n>>6,128|63&n):n<55296||n>=57344?r.push(224|n>>12,128|n>>6&63,128|63&n):(e++,n=65536+((1023&n)<<10|1023&t.charCodeAt(e)),r.push(240|n>>18,128|n>>12&63,128|n>>6&63,128|63&n))}return r}(t)},function(t){"function"==typeof define&&define.amd?define([],t):"object"==typeof exports&&(module.exports=t())}(function(){return qrcode});
/* FOODSTERS — canteen ordering web app (staff / vendor / admin) */
(function () {
  const cfg = window.FOODSTERS_CONFIG || {};
  const app = document.getElementById('app');
  if (!cfg.SUPABASE_URL || cfg.SUPABASE_URL.includes('YOUR-PROJECT')) {
    app.innerHTML = '<div class="center"><div class="brand">Foodsters</div><p>Setup needed: open <b>config.js</b> and paste your Supabase URL and anon key.</p></div>';
    return;
  }
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

  // ---------- helpers ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rs = (n) => '₹' + (n || 0);
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const nowHM = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
  const timeOf = (iso) => new Date(iso).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' });
  const itemsText = (items) => (items || []).map((i) => i.qty + ' × ' + i.name).join(', ');
  const STATUS = { new: 'Waiting', accepted: 'Accepted', preparing: 'Preparing', ready: 'On the way', delivered: 'Delivered', rejected: 'Rejected', cancelled: 'Cancelled' };
  const VSTATUS = { new: 'New', accepted: 'Accepted', preparing: 'Preparing', ready: 'Ready', delivered: 'Delivered' };
  const NEXT = { accepted: ['preparing', 'Start preparing'], preparing: ['ready', 'Mark ready'], ready: ['delivered', 'Delivered'] };
  const REASONS = ['Item finished', 'Too busy right now', 'Canteen closing'];
  let toastT;
  function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800); }
  function fail(e) { console.error(e); toast((e && e.message) || 'Something went wrong'); }

  // ---------- state ----------
  const S = {
    session: null, profile: null, mode: 'staff', tab: null,
    menu: [], spots: [], settings: { upi_id: '' }, orders: [], people: [],
    cart: JSON.parse(localStorage.getItem('fs_cart') || '{}'),
    spot: localStorage.getItem('fs_spot') || '', when: 'now', later: '', pay: 'cash', note: '',
    shotFile: null, shotName: '', busy: false, otpSent: false, loginEmail: '', resendAt: 0,
    rejecting: null, shotUrls: {}, pick: null, lunchDays: [], bills: [], myMonthly: [], unpaid: [], monthOrders: [], monthDays: [], lunchMonth: null, lunchSel: null, subEdit: false, lunchSpot: '', billMonth: null, anim: null, lunchDish: null, qview: 'open', accDate: null, accOrders: [], sound: false, voice: localStorage.getItem('fs_voice') !== 'off', alertsWanted: localStorage.getItem('fs_alerts') !== 'off', lang: localStorage.getItem('fs_lang') || 'en'
  };
  const monthOf = (d) => d.slice(0, 7);
  const addMonths = (m, n) => { const [y, mo] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mo - 1 + n, 1)); return d.toISOString().slice(0, 7); };
  const daysIn = (m) => { const [y, mo] = m.split('-').map(Number); return new Date(Date.UTC(y, mo, 0)).getUTCDate(); };
  const dayStr = (m, d) => m + '-' + String(d).padStart(2, '0');
  const tomorrow = () => { const d = new Date(today() + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
  const monthName = (m) => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const niceDate = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const liveOrder = (o) => !['rejected', 'cancelled'].includes(o.status);
  const payLabel = (o) => o.pay === 'monthly' ? 'Monthly bill' : (o.pay === 'upi' ? 'UPI' : 'Cash');
  const staffStatus = (o) => {
    if (o.status !== 'delivered') return STATUS[o.status];
    if (o.pay === 'monthly') return 'Delivered';
    return o.paid ? 'Completed' : 'Payment pending';
  };
  const staffChip = (o) => o.status === 'delivered' && o.pay !== 'monthly' && !o.paid ? 'c-new' : 'c-' + o.status;
  const saveCart = () => localStorage.setItem('fs_cart', JSON.stringify(S.cart));
  const isAvail = (m) => m.active && m.available_on === today();
  const menuOpenToday = () => S.menu.some(isAvail);

  // ---------- data ----------
  async function loadCommon() {
    const [m, s, st] = await Promise.all([
      sb.from('menu_items').select('*').order('category').order('sort').order('name'),
      sb.from('spots').select('*').order('sort').order('name'),
      sb.from('settings').select('*').eq('id', 1).maybeSingle()
    ]);
    if (m.error) throw m.error;
    S.menu = m.data || []; S.spots = s.data || []; S.settings = st.data || { upi_id: '' };
    if (!S.spot || !S.spots.some((x) => x.name === S.spot)) S.spot = (S.spots[0] || {}).name || '';
  }
  async function loadOrders() {
    let q = sb.from('orders').select('*');
    if (S.mode === 'staff') q = q.eq('user_id', S.session.user.id).order('created_at', { ascending: false }).limit(20);
    else q = q.eq('order_date', today()).order('token', { ascending: true });
    const { data, error } = await q;
    if (error) throw error;
    S.orders = data || [];
  }
  async function loadPeople() {
    const { data, error } = await sb.from('profiles').select('*').order('role').order('name');
    if (error) throw error; S.people = data || [];
  }
  async function loadExtra() {
    const me = S.session.user.id, m = monthOf(today());
    if (S.mode === 'staff') {
      const [ld, b, mo] = await Promise.all([
        sb.from('lunch_days').select('*').eq('user_id', me).gte('day', addMonths(m, -1) + '-01').order('day'),
        sb.from('monthly_bills').select('*').eq('user_id', me),
        sb.from('orders').select('*').eq('user_id', me).eq('pay', 'monthly').gte('order_date', addMonths(m, -1) + '-01')
      ]);
      if (ld.error) throw ld.error;
      S.lunchDays = ld.data || []; S.bills = b.data || []; S.myMonthly = (mo.data || []).filter(liveOrder);
    } else {
      const bm = S.billMonth || m, end = dayStr(bm, daysIn(bm));
      const [ld, up, mo, md, b, pp] = await Promise.all([
        sb.from('lunch_days').select('*').gte('day', today()).lte('day', tomorrow()),
        sb.from('orders').select('*').eq('status', 'delivered').eq('paid', false).order('order_date', { ascending: false }).limit(200),
        sb.from('orders').select('*').eq('pay', 'monthly').gte('order_date', bm + '-01').lte('order_date', end),
        sb.from('lunch_days').select('*').gte('day', bm + '-01').lte('day', end),
        sb.from('monthly_bills').select('*').eq('month', bm),
        sb.from('profiles').select('*')
      ]);
      if (ld.error) throw ld.error;
      S.lunchDays = ld.data || []; S.unpaid = (up.data || []).filter((o) => o.pay !== 'monthly');
      S.monthOrders = (mo.data || []).filter(liveOrder); S.monthDays = md.data || []; S.bills = b.data || [];
      if (S.mode === 'vendor') S.people = pp.data || [];
      const ad = S.accDate || today();
      if (ad === today()) S.accOrders = S.orders;
      else { const r = await sb.from('orders').select('*').eq('order_date', ad).order('token', { ascending: true }); if (r.error) throw r.error; S.accOrders = r.data || []; }
    }
  }
  async function refresh() {
    try { await loadCommon(); await loadOrders(); if (S.mode === 'admin') await loadPeople(); await loadExtra(); render(); } catch (e) { fail(e); }
    if (S.mode !== 'staff') cleanupScreenshots();
  }
  // Once a day, the canteen/admin phone deletes payment screenshots older than 6 months (keeps storage free)
  async function cleanupScreenshots() {
    try {
      if (localStorage.getItem('fs_cleanup') === today()) return;
      const c = new Date(today() + 'T00:00:00Z'); c.setUTCMonth(c.getUTCMonth() - 6); const cut = c.toISOString().slice(0, 10);
      const { data, error } = await sb.from('orders').select('id,screenshot_path').lt('order_date', cut).not('screenshot_path', 'is', null).limit(200);
      if (error) throw error;
      if (data.length) {
        const rm = await sb.storage.from('screenshots').remove(data.map((o) => o.screenshot_path));
        if (rm.error) throw rm.error;
        const up = await sb.from('orders').update({ screenshot_path: null }).in('id', data.map((o) => o.id));
        if (up.error) throw up.error;
      }
      localStorage.setItem('fs_cleanup', today());
    } catch (e) { console.warn('Screenshot cleanup skipped', e); }
  }

  let channel;
  function subscribe() {
    if (channel) sb.removeChannel(channel);
    channel = sb.channel('fs-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (p) => {
        if (p.eventType === 'INSERT' && S.mode !== 'staff' && p.new && p.new.source !== 'phone') announce(p.new);
        if (p.eventType === 'UPDATE' && S.mode === 'staff' && p.new && p.old && p.new.status !== p.old.status) toast('Order #' + p.new.token + ': ' + STATUS[p.new.status]);
        if (p.eventType === 'UPDATE' && S.mode === 'staff' && p.new && ['accepted', 'preparing', 'ready', 'delivered'].includes(p.new.status) && (!p.old || p.old.status !== p.new.status)) showAnim(p.new.status, p.new.token);
        loadOrders().then(loadExtra).then(render).catch(fail);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lunch_days' }, () => loadExtra().then(render).catch(fail))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, () => loadCommon().then(render).catch(fail))
      .subscribe();
  }

  // ---------- sound + voice alerts (canteen phone) ----------
  let actx, wakeLock, remindT;
  function chime(times) {
    if (!S.sound || !actx) return 0;
    actx.resume && actx.resume();
    const notes = [[988, 0], [740, 0.28], [988, 0.56], [1318, 0.84]];
    let end = 0;
    for (let r = 0; r < (times || 2); r++) {
      notes.forEach(([f, t0]) => {
        const t = actx.currentTime + r * 1.4 + t0, o = actx.createOscillator(), g = actx.createGain();
        o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(actx.destination);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        o.start(t); o.stop(t + 0.55); end = Math.max(end, r * 1.4 + t0 + 0.55);
      });
    }
    if (navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 400]);
    return end * 1000;
  }
  function say(text) {
    if (!S.voice || !text || !window.speechSynthesis) return;
    const hi = S.lang === 'hi', vs = speechSynthesis.getVoices();
    const u = new SpeechSynthesisUtterance(text);
    const v = hi ? vs.find((x) => /^hi/i.test(x.lang)) : (vs.find((x) => /en[-_]IN/i.test(x.lang)) || vs.find((x) => /^en/i.test(x.lang)));
    if (v) u.voice = v;
    u.lang = v ? v.lang : (hi ? 'hi-IN' : 'en-IN'); u.rate = 0.9; u.volume = 1;
    speechSynthesis.speak(u);
  }
  function spokenTime(hm) {
    const [h, m] = hm.split(':').map(Number), h12 = (h % 12) || 12;
    if (S.lang === 'hi') return m ? h12 + ' बजकर ' + m + ' मिनट पर' : h12 + ' बजे';
    return h12 + (m ? ' ' + String(m).padStart(2, '0') : '') + (h < 12 ? ' A M' : ' P M');
  }
  const T = {
    en: {
      order: (o, items, when) => 'New order. Token ' + o.token + ', from ' + o.customer_name + '. ' + items + '. ' + when + ', to ' + o.spot + '.' + (o.note ? ' Note: ' + o.note + '.' : ''),
      now: 'Deliver now', at: (t) => 'Deliver at ' + t,
      one: (t) => 'Reminder. Token ' + t + ' is waiting to be accepted.',
      many: (n) => 'Reminder. ' + n + ' orders are waiting to be accepted.',
      on: 'Sound and voice alerts are on.'
    },
    hi: {
      order: (o, items, when) => 'नया ऑर्डर। टोकन ' + o.token + ', ' + o.customer_name + ' से। ' + items + '। ' + when + ', ' + o.spot + ' में।' + (o.note ? ' नोट: ' + o.note + '।' : ''),
      now: 'अभी पहुँचाना है', at: (t) => t + ' पहुँचाना है',
      one: (t) => 'याद दिलाना। टोकन ' + t + ' स्वीकार होने का इंतज़ार कर रहा है।',
      many: (n) => 'याद दिलाना। ' + n + ' ऑर्डर स्वीकार होने का इंतज़ार कर रहे हैं।',
      on: 'आवाज़ अलर्ट चालू हैं।'
    }
  };
  const tr = () => T[S.lang] || T.en;
  function announce(o) {
    const wait = chime(2);
    const items = (o.items || []).map((i) => i.qty + ' ' + i.name).join(', ');
    const when = o.deliver_at ? tr().at(spokenTime(o.deliver_at)) : tr().now;
    setTimeout(() => say(tr().order(o, items, when)), wait + 200);
  }
  function remindWaiting() {
    const waiting = S.orders.filter((o) => o.status === 'new' && Date.now() - new Date(o.created_at).getTime() > 60000);
    if (!waiting.length || !S.sound) return;
    const wait = chime(1);
    setTimeout(() => say(waiting.length === 1 ? tr().one(waiting[0].token) : tr().many(waiting.length)), wait + 200);
  }
  async function keepAwake() {
    try { if ('wakeLock' in navigator) { wakeLock = await navigator.wakeLock.request('screen'); } } catch (e) {}
  }
  function startAlerts() {
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { toast('Sound is not supported on this phone'); return; }
    S.sound = true; keepAwake();
    if (window.speechSynthesis) {
      speechSynthesis.getVoices();
      try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); speechSynthesis.resume(); } catch (e) {}
    } else if (S.voice) toast('This browser has no voice. Open Foodsters in Chrome for spoken alerts.');
    clearInterval(remindT); remindT = setInterval(remindWaiting, 60000);
    const wait = chime(1);
    setTimeout(() => say(tr().on), wait + 200);
  }
  // ---------- canteen-only reminders: scheduled soon / order running late ----------
  const DUE_SOON = 15, LATE_AFTER = 15, SNOOZE = 5;
  const nowMs = () => Date.now() + (window.__fsShift || 0);
  const istMin = (ms) => { const p = new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }).split(':'); return Number(p[0]) * 60 + Number(p[1]); };
  const hmMin = (hm) => { const p = String(hm).split(':'); return Number(p[0]) * 60 + Number(p[1]); };
  const fmtHM = (hm) => { const [h, m] = String(hm).split(':').map(Number); return ((h % 12) || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };
  let ack = {}; try { const a = JSON.parse(localStorage.getItem('fs_ack') || '{}'); if (a.d === today()) ack = a.v || {}; } catch (e) {}
  const saveAck = () => { try { localStorage.setItem('fs_ack', JSON.stringify({ d: today(), v: ack })); } catch (e) {} };
  const lastSound = {};
  // timing of one open order: kind 'wait' | 'soon' | 'late', with minutes
  function dueInfo(o) {
    if (!['new', 'accepted', 'preparing', 'ready'].includes(o.status) || o.is_lunch || o.order_date !== today()) return null;
    const now = nowMs();
    if (o.deliver_at) {
      const left = hmMin(o.deliver_at) - istMin(now);
      if (left < 0) return { kind: 'late', mins: -left, sched: true };
      return { kind: left <= DUE_SOON ? 'soon' : 'wait', mins: left, sched: true };
    }
    const age = Math.max(0, Math.floor((now - new Date(o.created_at).getTime()) / 60000));
    return { kind: age >= LATE_AFTER ? 'late' : 'wait', mins: age, sched: false };
  }
  function dueAlerts() {
    if (S.mode !== 'vendor') return [];
    const now = nowMs(), out = [];
    S.orders.forEach((o) => {
      const d = dueInfo(o); if (!d || d.kind === 'wait') return;
      const key = (d.kind === 'soon' ? 's' : 'l') + o.id;
      if (d.kind === 'soon' && ack[key]) return;
      if (d.kind === 'late' && ack[key] && ack[key] > now) return;
      out.push({ o: o, d: d, key: key });
    });
    return out;
  }
  function dueChip(o) {
    const d = dueInfo(o); if (!d) return '';
    if (d.kind === 'late') return '<span class="chip c-late">' + (d.sched ? d.mins + ' min past ' + fmtHM(o.deliver_at) : d.mins + ' min waiting') + '</span>';
    if (d.sched) return '<span class="chip c-due">' + (d.kind === 'soon' ? 'Due in ' + d.mins + ' min' : 'For ' + fmtHM(o.deliver_at)) + '</span>';
    return '<span class="chip c-wait">' + d.mins + ' min</span>';
  }
  function dueBanner() {
    const all = dueAlerts(); if (!all.length) return '';
    all.sort((p, q) => (p.d.kind === 'late' ? 0 : 1) - (q.d.kind === 'late' ? 0 : 1) || q.d.mins - p.d.mins);
    const list = all.slice(0, 3), more = all.length - list.length;
    return '<div class="due-wrap" role="alert">' + list.map((x) => {
      const o = x.o, d = x.d, soon = d.kind === 'soon';
      return '<div class="due ' + (soon ? 'due-soon' : 'due-late') + '"><b>' + icon(soon ? 'clock' : 'bell', 18) + ' #' + o.token + ' ' + esc(o.customer_name) +
        (soon ? ' is due at ' + fmtHM(o.deliver_at) : ' not delivered yet') + '</b>' +
        '<div class="small">' + esc(itemsText(o.items)) + ' · ' + esc(o.spot) + ' · ' +
        (soon ? (d.mins ? d.mins + ' min left, start preparing.' : 'Deliver now.') : d.sched ? d.mins + ' min past its time.' : d.mins + ' min since ordered.') + '</div>' +
        '<div class="pills"><button class="btn ghost" data-act="dueack" data-v="' + x.key + '">' + (soon ? 'Got it' : 'Remind in ' + SNOOZE + ' min') + '</button>' +
        '<button class="btn primary" data-act="dueshow" data-id="' + o.id + '">Show order</button></div></div>';
    }).join('') + (more ? '<div class="small bold" style="color:#7F1D1D">+ ' + more + ' more need attention. See the red cards in Orders.</div>' : '') + '</div>';
  }
  const DUE_T = {
    en: { soon: (o, m) => 'Reminder. Token ' + o.token + ', ' + o.customer_name + ', is due in ' + m + ' minutes, at ' + spokenTime(o.deliver_at) + '. ' + o.spot + '.',
      late: (o, m) => 'Late order. Token ' + o.token + ', ' + o.customer_name + ', ' + m + ' minutes, not delivered yet. ' + o.spot + '.' },
    hi: { soon: (o, m) => 'याद दिलाना। टोकन ' + o.token + ', ' + o.customer_name + ', ' + m + ' मिनट में, ' + spokenTime(o.deliver_at) + ' पहुँचाना है। ' + o.spot + '।',
      late: (o, m) => 'देर हो रही है। टोकन ' + o.token + ', ' + o.customer_name + ', ' + m + ' मिनट हो गए, अभी डिलीवर नहीं हुआ। ' + o.spot + '।' }
  };
  function dueTick() {
    if (S.mode !== 'vendor' || !S.session) return;
    const now = nowMs(), speak = [];
    dueAlerts().forEach((x) => {
      const last = lastSound[x.key];
      if (x.d.kind === 'soon' ? !last : (!last || now - last >= SNOOZE * 60000 || (ack[x.key] && last < ack[x.key]))) {
        lastSound[x.key] = now; speak.push(x);
      }
    });
    if (speak.length && S.sound) {
      const wait = chime(1), t = DUE_T[S.lang] || DUE_T.en;
      setTimeout(() => speak.slice(0, 3).forEach((x) => say(x.d.kind === 'soon' ? t.soon(x.o, x.d.mins) : t.late(x.o, x.d.mins))), wait + 200);
    }
    const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (!typing && !S.anim) render();
  }
  setInterval(dueTick, 30000);

  const beep = () => chime(2);
  // ---------- order animations (drawn in code: no images, no storage) ----------
  const ANIM = {
    placed: ['Order placed!', '<svg viewBox="0 0 120 120" class="an-pop" aria-hidden="true"><circle cx="60" cy="60" r="48" fill="#C2410C"/><path class="an-draw" d="M38 62 l15 15 l30 -32" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>'],
    new: ['Sent to the canteen', '<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="an-ring" cx="60" cy="60" r="30" fill="none" stroke="#C2410C" stroke-width="4"/><circle class="an-ring an-d2" cx="60" cy="60" r="30" fill="none" stroke="#C2410C" stroke-width="4"/><circle cx="60" cy="60" r="26" fill="#FFEDD5"/><path d="M48 56h24M48 66h16" stroke="#C2410C" stroke-width="6" stroke-linecap="round"/></svg>'],
    accepted: ['Accepted by the canteen', '<svg viewBox="0 0 120 120" class="an-bounce" aria-hidden="true"><circle cx="60" cy="60" r="44" fill="#15803D"/><path class="an-draw" d="M40 62 l13 13 l28 -30" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>'],
    preparing: ['Being prepared', '<svg viewBox="0 0 120 120" aria-hidden="true"><path class="an-steam" d="M48 40c-6-8 6-12 0-20" fill="none" stroke="#A8A29E" stroke-width="4" stroke-linecap="round"/><path class="an-steam an-d2" d="M62 38c-6-8 6-12 0-20" fill="none" stroke="#A8A29E" stroke-width="4" stroke-linecap="round"/><path class="an-steam an-d3" d="M76 40c-6-8 6-12 0-20" fill="none" stroke="#A8A29E" stroke-width="4" stroke-linecap="round"/><g class="an-lid"><rect x="30" y="46" width="60" height="8" rx="4" fill="#57534E"/><rect x="54" y="40" width="12" height="8" rx="3" fill="#57534E"/></g><path d="M30 56h60v22a16 16 0 0 1-16 16H46a16 16 0 0 1-16-16z" fill="#C2410C"/><rect x="20" y="60" width="12" height="6" rx="3" fill="#9A3412"/><rect x="88" y="60" width="12" height="6" rx="3" fill="#9A3412"/><path class="an-flame" d="M52 104c0-6 8-8 8-14 0 6 8 8 8 14z" fill="#F59E0B"/></svg>'],
    ready: ['On the way to you', '<svg viewBox="0 0 160 120" aria-hidden="true"><g class="an-road"><rect x="0" y="104" width="30" height="4" rx="2" fill="#D6D3D1"/><rect x="50" y="104" width="30" height="4" rx="2" fill="#D6D3D1"/><rect x="100" y="104" width="30" height="4" rx="2" fill="#D6D3D1"/><rect x="150" y="104" width="30" height="4" rx="2" fill="#D6D3D1"/></g><g class="an-ride"><rect x="40" y="46" width="30" height="26" rx="5" fill="#C2410C"/><path d="M70 82h34l-8-22h-14" fill="none" stroke="#1C1917" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 82h40" stroke="#1C1917" stroke-width="6" stroke-linecap="round"/><circle cx="42" cy="88" r="10" fill="#1C1917"/><circle cx="42" cy="88" r="4" fill="#E7E5E4"/><circle cx="104" cy="88" r="10" fill="#1C1917"/><circle cx="104" cy="88" r="4" fill="#E7E5E4"/><circle cx="88" cy="40" r="8" fill="#FDBA74"/><path d="M84 50l-4 14h14" fill="none" stroke="#1C1917" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g><path class="an-wind" d="M10 60h20M4 72h22" stroke="#A8A29E" stroke-width="4" stroke-linecap="round"/></svg>'],
    delivered: ['Delivered. Enjoy!', '<svg viewBox="0 0 120 120" aria-hidden="true"><g class="an-confetti"><rect x="20" y="10" width="6" height="10" fill="#C2410C"/><rect x="40" y="4" width="6" height="10" fill="#15803D"/><rect x="70" y="8" width="6" height="10" fill="#2563EB"/><rect x="92" y="12" width="6" height="10" fill="#F59E0B"/><circle cx="56" cy="16" r="4" fill="#DB2777"/><circle cx="84" cy="2" r="4" fill="#15803D"/></g><g class="an-pop"><path d="M36 50h48l-4 50H40z" fill="#C2410C"/><path d="M48 50v-8a12 12 0 0 1 24 0v8" fill="none" stroke="#9A3412" stroke-width="5"/><path class="an-draw" d="M48 76l8 8l16 -16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>']
  };
  function animBlock(kind, big) {
    const a = ANIM[kind]; if (!a) return '';
    return '<div class="anim' + (big ? ' big' : '') + '">' + a[1] + '<div class="anim-label">' + a[0] + '</div></div>';
  }
  let animT;
  function showAnim(kind, token) {
    S.anim = { kind, token }; render();
    clearTimeout(animT); animT = setTimeout(() => { S.anim = null; render(); }, 2800);
  }

  // ---------- image compression ----------
  function compress(file) {
    return new Promise((res, rej) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const max = 1200, k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? res(b) : rej(new Error('Could not read image'))), 'image/jpeg', 0.7);
      };
      img.onerror = () => rej(new Error('Please choose an image file')); img.src = url;
    });
  }

  // Foodster's logo, built in (no separate file to upload)
  const LOGO_SRC = 'data:image/webp;base64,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';

  // ---------- icons (inline, decorative) ----------
  const ICO = {
    cup: '<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 10h2a2 2 0 0 1 0 4h-2"/><path d="M8 2.5c-.6 1 .6 2-.2 3M12 2.5c-.6 1 .6 2-.2 3"/>',
    bowl: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M7 7c1-2 3-2 4 0M13 6c1-2 3-2 4 0"/>',
    sandwich: '<path d="M3 15l9-9 9 9z"/><path d="M4 18h16"/><path d="M7 15l1.5 1.5L10 15l1.5 1.5L13 15l1.5 1.5L16 15"/>',
    plate: '<circle cx="12" cy="13" r="7"/><circle cx="12" cy="13" r="3.5"/><path d="M3 4v5a2 2 0 0 0 2 2M5 4v18M21 4c-2 1-2 6 0 7v11"/>',
    glass: '<path d="M6 3h12l-1.5 17a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1z"/><path d="M7 9h10"/>',
    food: '<path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 3c-2 0-3 3-3 6s1 4 3 4v8"/>',
    menu: '<path d="M4 5h16M4 12h16M4 19h10"/>',
    cal: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
    bag: '<path d="M6 8h12l-1 12H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    fire: '<path d="M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-7z"/>',
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/><circle cx="12" cy="18" r="1.5"/>',
    rupee: '<path d="M6 4h12M6 9h12M9 4c6 0 6 10 0 10H6l8 7"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    pin: '<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 19h16"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'
  };
  const icon = (k, size) => '<svg class="ico" width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICO[k] || ICO.food) + '</svg>';
  const CATS = [
    [/tea|coffee|chai|hot drink|beverage/i, 'cup', 'cat-amber'],
    [/refresh|juice|lassi|lemon|soda|buttermilk|cold|shake/i, 'glass', 'cat-sky'],
    [/breakfast|poha|upma|idli|dosa|maggi/i, 'bowl', 'cat-green'],
    [/snack|sandwich|fries|toast|bread|samosa|pav/i, 'sandwich', 'cat-orange'],
    [/lunch|thali|meal|rice|dinner|biryani/i, 'plate', 'cat-rose']
  ];
  const catLook = (c) => { const hit = CATS.find((x) => x[0].test(c || '')); return hit ? { ico: hit[1], cls: hit[2] } : { ico: 'food', cls: 'cat-stone' }; };
  const greet = () => { const h = Number(new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).slice(0, 2)); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
  const firstName = () => ((S.profile && S.profile.name) || '').split(' ')[0];

  // ---------- views ----------
  function header(dark) {
    const p = S.profile;
    const sw = p.role === 'admin'
      ? '<select data-change="mode" aria-label="Switch view" style="width:auto;min-height:38px">' +
        [['staff', 'Order'], ['vendor', 'Canteen'], ['admin', 'Admin']].map((m) => '<option value="' + m[0] + '"' + (S.mode === m[0] ? ' selected' : '') + '>' + m[1] + '</option>').join('') + '</select>'
      : '';
    return '<header class="top' + (dark ? ' dark' : '') + '"><div class="brandbox"><span class="logo-pill">' + '<img class="logo" src="' + LOGO_SRC + '" alt="Foodster\'s" width="554" height="158">' + '</span><span class="who">' + esc(p.name || p.email || '') + (dark ? ' · Canteen' : '') + '</span></div>' +
      '<div class="row">' + sw + '<button class="signout' + (dark ? ' dark' : '') + '" data-act="signout">Sign out</button></div></header>';
  }
  function tabbar(tabs) {
    const TI = { usage: 'gauge', menu: 'menu', lunch: 'cal', orders: 'bag', queue: 'bell', kitchen: 'fire', delivery: 'truck', vlunch: 'users', money: 'rupee', vmenu: 'list', items: 'list', spots: 'pin', settings: 'gear', people: 'users' };
    return '<nav class="bar" aria-label="Main"><div class="in">' + tabs.map((t) => '<button class="tab' + (S.tab === t[0] ? ' on' : '') + '" data-act="tab" data-v="' + t[0] + '"' + (S.tab === t[0] ? ' aria-current="page"' : '') + '><span class="tab-ico">' + icon(TI[t[0]] || 'food', 22) + '</span><span>' + t[1] + '</span></button>').join('') + '</div></nav>';
  }

  function viewLogin() {
    return '<main class="center login" style="display:flex;flex-direction:column;gap:14px;text-align:left;max-width:400px;margin:0 auto">' +
      '<div class="login-hero">' + '<img class="logo" src="' + LOGO_SRC + '" alt="Foodster\'s" width="554" height="158">' + '<div class="login-icons" aria-hidden="true"><span class="cat-amber">' + icon('cup', 26) + '</span><span class="cat-green">' + icon('bowl', 26) + '</span><span class="cat-orange">' + icon('sandwich', 26) + '</span><span class="cat-rose">' + icon('plate', 26) + '</span></div>' +
      '<h1 class="login-title">Order from the school canteen</h1><p class="muted" style="margin:0">Delivered to your desk. Sign in with your email.</p></div>' +
      (S.otpSent
        ? '<div class="field"><label for="otp">Enter the code we emailed to ' + esc(S.loginEmail) + '</label><input id="otp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Code"></div>' +
          '<div class="small muted">Not in your inbox? Check Spam or Promotions.</div>' +
          '<button class="btn primary big" data-act="verify"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Checking…' : 'Sign in') + '</button>' +
          '<div class="row"><button class="btn ghost" data-act="relogin">Change email</button><button class="btn ghost" data-act="resend"' + (S.resendAt > Date.now() ? ' disabled' : '') + '>Resend code</button></div>'
        : '<div class="field"><label for="em">Your email</label><input id="em" type="email" autocomplete="email" placeholder="name@school.com"></div>' +
          '<button class="btn primary big" data-act="login"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Sending…' : 'Email me a code') + '</button>') +
      '<div class="small muted" style="text-align:center">Foodsters · ' + APP_VERSION + '</div></main>';
  }
  function viewName() {
    return '<main class="center login" style="display:flex;flex-direction:column;gap:14px;text-align:left;max-width:400px;margin:0 auto">' +
      '<div class="login-hero">' + '<img class="logo" src="' + LOGO_SRC + '" alt="Foodster\'s" width="554" height="158">' + '<h1 class="login-title">Welcome! What\'s your name?</h1><p class="muted" style="margin:0">Use your full name. Many people share a first name, so the canteen needs both to find you.</p></div>' +
      '<div class="grid2"><div class="field"><label for="fn">First name</label><input id="fn" type="text" maxlength="30" autocomplete="given-name" placeholder="Priya" aria-describedby="nmerr"></div>' +
      '<div class="field"><label for="ln">Last name</label><input id="ln" type="text" maxlength="30" autocomplete="family-name" placeholder="Sharma" aria-describedby="nmerr"></div></div>' +
      '<div id="nmerr" class="small" style="color:var(--bad)" role="alert"></div>' +
      '<button class="btn primary big" data-act="savename">Continue</button></main>';
  }

  // ----- staff -----
  function cartLines() {
    return S.menu.filter((m) => S.cart[m.id] > 0 && isAvail(m)).map((m) => ({ m, qty: S.cart[m.id], sum: m.price * S.cart[m.id] }));
  }
  function staffMenu() {
    if (!S.menu.length) return '<div class="center muted">The menu hasn\'t been added yet.</div>';
    S._lunchBanner = !!(bookedToday() && !lunchOrderToday() && menuOpenToday());
    if (!menuOpenToday()) return '<div class="center"><div class="bold" style="font-size:17px">Today\'s menu isn\'t ready yet</div><div class="muted" style="margin-top:6px">The canteen will open it soon. This page updates by itself.</div></div>';
    const nAv = S.menu.filter(isAvail).length;
    let html = '<section class="hello"><div><div class="hello-hi">' + greet() + (firstName() ? ', ' + esc(firstName()) : '') + '</div><div class="hello-sub">' + nAv + ' item' + (nAv === 1 ? '' : 's') + ' on today\'s menu · delivered to your desk</div></div><span class="hello-ico" aria-hidden="true">' + icon('bag', 28) + '</span></section>';
    let cat = null;
    html += S._lunchBanner ? '<button class="card new-order" data-act="tab" data-v="lunch" style="text-align:left;cursor:pointer;width:100%;font:inherit;display:flex;flex-direction:column;gap:2px"><span class="bold">Your subscription lunch is today</span><span class="small muted">Tap to choose your dish</span></button>' : '', cat = null;
    S.menu.filter(isAvail).forEach((m) => {
      const lk = catLook(m.category);
      if (m.category !== cat) { cat = m.category; html += '<h2 class="cat-h"><span class="cat-ico ' + lk.cls + '">' + icon(lk.ico, 18) + '</span>' + esc(cat) + '</h2>'; }
      const q = S.cart[m.id] || 0;
      html += '<div class="card item' + (q ? ' in-cart' : '') + '"><div class="row"><div class="item-l"><span class="item-ico ' + lk.cls + '" aria-hidden="true">' + icon(lk.ico, 22) + '</span><div><div class="bold">' + esc(m.name) + '</div><div class="price">' + rs(m.price) + '</div></div></div>' +
        (q === 0 ? '<button class="btn" data-act="add" data-id="' + m.id + '">Add</button>'
          : '<div class="stepper"><button data-act="sub" data-id="' + m.id + '" aria-label="Remove one">−</button><b style="min-width:18px;text-align:center">' + q + '</b><button data-act="add" data-id="' + m.id + '" aria-label="Add one">+</button></div>') +
        '</div></div>';
    });
    const lines = cartLines(), n = lines.reduce((a, l) => a + l.qty, 0), tot = lines.reduce((a, l) => a + l.sum, 0);
    if (n) html += '<div class="float"><button class="btn primary big" data-act="tab" data-v="cart"><span>' + n + ' item' + (n > 1 ? 's' : '') + ' · ' + rs(tot) + '</span><span>View cart</span></button></div>';
    return html;
  }
  function laterTimes() {
    const out = [], cur = nowHM();
    for (let h = 7; h <= 18; h++) for (const mm of ['00', '30']) { const t = String(h).padStart(2, '0') + ':' + mm; if (t > cur) out.push(t); }
    return out;
  }
  function staffCart() {
    const lines = cartLines(), tot = lines.reduce((a, l) => a + l.sum, 0);
    if (!lines.length) return '<div class="center muted">Your cart is empty.</div><button class="btn" data-act="tab" data-v="menu">Back to menu</button>';
    const times = laterTimes(); if (S.when === 'later' && !times.includes(S.later)) S.later = times[0] || '';
    return '<button class="btn ghost" data-act="tab" data-v="menu" style="align-self:flex-start">Back to menu</button>' +
      '<div class="card"><h2>Your order</h2>' + lines.map((l) => '<div class="row"><span>' + l.qty + ' × ' + esc(l.m.name) + '</span><b>' + rs(l.sum) + '</b></div>').join('') +
      '<div class="row bold" style="border-top:1px dashed var(--line);padding-top:8px"><span>Total</span><span>' + rs(tot) + '</span></div></div>' +
      '<div class="field"><label for="spot">Deliver to</label><select id="spot" data-change="spot">' +
      S.spots.map((s) => '<option' + (s.name === S.spot ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></div>' +
      '<div class="field"><span class="label">When</span><div class="pills"><button class="btn' + (S.when === 'now' ? ' on' : '') + '" data-act="when" data-v="now">Now</button>' +
      '<button class="btn' + (S.when === 'later' ? ' on' : '') + '" data-act="when" data-v="later"' + (times.length ? '' : ' disabled') + '>Schedule</button></div>' +
      (S.when === 'later' ? '<select aria-label="Delivery time" data-change="later">' + times.map((t) => '<option' + (t === S.later ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' : '') + '</div>' +
      '<div class="field"><span class="label">Payment</span><div class="pills"><button class="btn' + (S.pay === 'cash' ? ' on' : '') + '" data-act="pay" data-v="cash">Cash on delivery</button>' +
      '<button class="btn' + (S.pay === 'upi' ? ' on' : '') + '" data-act="pay" data-v="upi">UPI</button></div>' +
      (S.pay === 'upi' ? '<div class="card" style="border:1px solid var(--line)"><div class="small">Pay <b>' + rs(tot) + '</b> to the canteen UPI ID below. You can upload the screenshot <b>now or later</b> from My orders.</div>' +
        upiQR(tot, 'Foodsters order') +
        '<label class="btn" for="shot" style="display:flex;align-items:center;justify-content:center;border-style:dashed">' + (S.shotName ? 'Screenshot added — tap to change' : 'Upload screenshot now (optional)') + '</label>' +
        '<input id="shot" type="file" accept="image/*" data-change="shot" style="display:none"></div>' : '') + '</div>' +
      '<div class="field"><label for="note">Note for canteen (optional)</label><textarea id="note" rows="2" maxlength="200" data-input="note" placeholder="e.g. less sugar, no onion">' + esc(S.note) + '</textarea></div>' +
      '<button class="btn primary big" data-act="place"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Placing order…' : 'Place order · ' + rs(tot)) + '</button>';
  }
  // UPI payment QR (amount pre-filled) drawn on the phone; Save button for "scan from gallery"
  const DEFAULT_UPI = 'paytm.s2h4rls@pty';  // canteen's Paytm UPI (same as the flyer); Admin → Settings overrides it
  const upiId = () => ((S.settings && S.settings.upi_id) || '').trim() || DEFAULT_UPI;
  const APP_VERSION = '19 Dec 2026 · v18';
  function upiLink(amount, note) {
    const id = upiId();
    return 'upi://pay?pa=' + id.replace(/[^A-Za-z0-9._@-]/g, '') + '&pn=' + encodeURIComponent('Foodsters Canteen') + (amount ? '&am=' + Number(amount).toFixed(2) : '') + '&cu=INR' + (note ? '&tn=' + encodeURIComponent(note) : '');
  }
  function upiQR(amount, note, small) {
    const link = upiLink(amount, note); if (!link || typeof qrcode !== 'function') return '';
    let url = '';
    try { const q = qrcode(0, 'M'); q.addData(link); q.make(); url = q.createDataURL(8, 4); } catch (e) { return ''; }
    const file = 'Foodsters-pay-' + (amount || '') + '.gif';
    return '<div class="upi-qr' + (small ? ' small' : '') + '">' +
      '<div class="upi-top"><span class="upi-amt">' + (amount ? rs(amount) : '') + '</span><span class="upi-id">UPI ID<br><b>' + esc(upiId()) + '</b></span></div>' +
      '<img src="' + url + '" alt="UPI payment QR code for ' + esc(upiId()) + (amount ? ', ' + rs(amount) : '') + '" width="200" height="200">' +
      '<div class="pills"><a class="btn ghost" href="' + url + '" download="' + file + '" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;text-decoration:none">' + icon('download', 18) + ' Save QR</a><button class="btn ghost" data-act="copyupi">Copy UPI ID</button></div>' +
      '<div class="small muted" style="text-align:center">Paying on this phone? Tap <b>Save QR</b>, then in GPay, PhonePe or Paytm tap <b>Scan → upload from gallery</b>.</div></div>';
  }
  async function uploadShot(file) {
    const blob = await compress(file);
    const path = S.session.user.id + '/' + Date.now() + '.jpg';
    const up = await sb.storage.from('screenshots').upload(path, blob, { contentType: 'image/jpeg' });
    if (up.error) throw up.error;
    return path;
  }
  function upiBox(amount, change, id) {
    return ('<details class="upi-details"><summary>' + icon('rupee', 16) + ' Pay ' + rs(amount) + ' by UPI: show QR and UPI ID</summary>' + upiQR(amount, change === 'billshot' ? 'Foodsters lunch ' + id : 'Foodsters order', true) + '</details>') +
      '<label class="btn primary" for="' + change + id + '" style="display:flex;align-items:center;justify-content:center">Upload payment screenshot</label>' +
      '<input id="' + change + id + '" type="file" accept="image/*" data-change="' + change + '" data-id="' + id + '" style="display:none">';
  }
  function staffOrders() {
    if (!S.orders.length) return '<div class="center muted">No orders yet.</div>';
    const flow = ['new', 'accepted', 'preparing', 'ready', 'delivered'];
    const active = S.orders.find((o) => ['new', 'accepted', 'preparing', 'ready'].includes(o.status));
    const owe = S.orders.filter((o) => o.status === 'delivered' && o.pay !== 'monthly' && !o.paid);
    let html = '';
    if (active) html += '<div class="card" style="align-items:center">' + animBlock(active.status, true) + '<div class="small muted">Token #' + active.token + ' · ' + esc(itemsText(active.items)) + '</div></div>';
    if (owe.length) html += '<div class="note">You have ' + owe.length + ' unpaid order' + (owe.length > 1 ? 's' : '') + ' · ' + rs(owe.reduce((x, o) => x + o.total, 0)) + '. Pay the canteen and upload the screenshot below.</div>';
    return html + S.orders.map((o) => {
      const i = flow.indexOf(o.status), pending = o.status === 'delivered' && o.pay !== 'monthly' && !o.paid;
      const earlyUpi = o.pay === 'upi' && !o.paid && o.status !== 'delivered' && liveOrder(o);
      return '<div class="card"><div class="row"><span class="token">#' + o.token + (o.is_lunch ? ' <span class="chip c-accepted">Lunch</span>' : '') + '</span><span class="chip ' + staffChip(o) + '">' + staffStatus(o) + '</span></div>' +
        '<div>' + esc(itemsText(o.items)) + '</div>' +
        '<div class="small muted">' + (o.order_date === today() ? 'Today' : esc(niceDate(o.order_date))) + ' ' + timeOf(o.created_at) + ' · ' + esc(o.spot) + ' · ' + (o.deliver_at ? 'at ' + esc(o.deliver_at) + ' · ' : '') + payLabel(o) + ' ' + rs(o.total) + (o.pay !== 'monthly' && o.paid ? ' · Paid' : '') + '</div>' +
        (i >= 0 ? '<div class="steps">' + flow.map((_, k) => '<span class="' + (k <= i ? 'on' : '') + '"></span>').join('') + '</div>' : '') +
        (o.status === 'rejected' ? '<div class="note">Reason: ' + esc(o.reject_reason || '—') + '</div>' : '') +
        (pending || earlyUpi ? upiBox(o.total, 'latershot', o.id) : '') +
        '<div class="row wrap">' + (o.status === 'new' ? '<button class="btn bad" data-act="cancel" data-id="' + o.id + '">Cancel order</button>' : '') +
        (o.is_lunch ? '' : '<button class="btn ghost" data-act="reorder" data-id="' + o.id + '">Reorder</button>') + '</div></div>';
    }).join('');
  }

  // ----- staff: lunch subscription -----
  const lunchDishes = () => { const av = S.menu.filter(isAvail), l = av.filter((m) => /lunch/i.test(m.category || '')); return l.length ? l : av; };
  const bookedToday = () => S.lunchDays.find((d) => d.day === today());
  const lunchOrderToday = () => S.orders.find((o) => o.is_lunch && o.order_date === today() && liveOrder(o));
  function lunchToday() {
    const b = bookedToday(); if (!b) return '';
    const lo = lunchOrderToday();
    if (lo) return '<div class="card" style="align-items:center"><div class="bold">Today\'s lunch: ' + esc(itemsText(lo.items)) + '</div><div class="small muted">Delivering to ' + esc(lo.spot) + ' · added to your monthly bill</div>' + animBlock(lo.status, false) + '</div>';
    const dishes = lunchDishes();
    if (!dishes.length) return '<div class="card new-order"><div class="bold">You have lunch today</div><div class="small muted">The canteen hasn\'t opened today\'s menu yet. Check back soon.</div></div>';
    if (!S.lunchDish || !dishes.some((m) => m.id === S.lunchDish)) S.lunchDish = dishes[0].id;
    return '<div class="card new-order"><div class="bold" style="font-size:17px">Your subscription lunch today: choose your dish</div>' +
      dishes.map((m) => '<label class="row" style="padding:6px 0;border-bottom:1px solid var(--soft);cursor:pointer"><span><span style="font-weight:500">' + esc(m.name) + '</span> <span class="small muted">' + rs(m.price) + '</span></span><input type="radio" name="dish" data-change="dish" value="' + m.id + '"' + (m.id === S.lunchDish ? ' checked' : '') + ' style="width:22px;height:22px;min-height:0"></label>').join('') +
      '<div class="small muted">Delivered to ' + esc(b.spot) + '. Added to your monthly bill.</div>' +
      '<button class="btn primary big" data-act="lunchorder"' + (S.busy ? ' disabled' : '') + '>Confirm today\'s lunch</button></div>';
  }
  function staffLunch() {
    const cur = monthOf(today()), t = today();
    if (!S.lunchMonth) S.lunchMonth = cur;
    const m = S.lunchMonth;
    const upcoming = S.lunchDays.filter((d) => d.day > t).sort((a, b) => (a.day < b.day ? -1 : 1));
    const editing = S.subEdit || !upcoming.length && !bookedToday();
    const mOrders = S.myMonthly.filter((o) => monthOf(o.order_date) === cur), amt = mOrders.reduce((x, o) => x + o.total, 0);
    const bill = S.bills.find((b) => b.month === cur);
    let html = lunchToday();
    if (!editing) {
      const spot = upcoming[0] ? upcoming[0].spot : (bookedToday() || {}).spot;
      html += '<div class="card"><div class="row"><span class="bold" style="font-size:17px">My lunch subscription</span><span class="chip c-delivered">Active</span></div>' +
        (upcoming.length ? '<div class="small muted">' + upcoming.length + ' upcoming lunch day' + (upcoming.length === 1 ? '' : 's') + (spot ? ' · delivered to ' + esc(spot) : '') + '. Tap ✕ to cancel a day (until the day before).</div>' : '') +
        '<div class="row wrap" style="justify-content:flex-start;gap:6px">' + (upcoming.length ? upcoming.map((d) => '<span class="daychip">' + niceDate(d.day) + ' <button class="daychip-x" data-act="lcancel" data-v="' + d.day + '" aria-label="Cancel lunch on ' + niceDate(d.day) + '">✕</button></span>').join('') : '<span class="small muted">Only today is booked. Tap Edit days to add more.</span>') + '</div>' +
        '<div class="pills"><button class="btn primary" data-act="subedit">Edit days</button><button class="btn bad" data-act="subcancel">Cancel subscription</button></div></div>';
    } else {
      const booked = new Set(S.lunchDays.filter((d) => monthOf(d.day) === m).map((d) => d.day));
      if (!S.lunchSel || S.lunchSel.m !== m) { S.lunchSel = new Set(booked); S.lunchSel.m = m; }
      if (!S.lunchSpot) { const any = S.lunchDays.find((d) => d.day >= t); S.lunchSpot = any ? any.spot : S.spot; }
      const first = new Date(m + '-01T00:00:00Z').getUTCDay(), lead = (first + 6) % 7, n = daysIn(m);
      let cal = '<div class="cal">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => '<div class="cal-h">' + x + '</div>').join('');
      for (let k = 0; k < lead; k++) cal += '<div></div>';
      for (let d = 1; d <= n; d++) {
        const ds = dayStr(m, d), locked = ds <= t, on = locked ? booked.has(ds) : S.lunchSel.has(ds);
        cal += '<button class="cal-d' + (on ? ' on' : '') + (locked ? ' locked' : '') + (ds === t ? ' today' : '') + '"' + (locked ? ' disabled' : ' data-act="lday" data-v="' + ds + '"') + ' aria-pressed="' + on + '" aria-label="' + niceDate(ds) + '">' + d + '</button>';
      }
      cal += '</div>';
      const futSel = Array.from(S.lunchSel).filter((x) => x > t);
      html += '<div class="card"><div class="bold" style="font-size:17px">' + (upcoming.length ? 'Edit your lunch days' : 'Subscribe to lunch') + '</div>' +
        '<div class="small muted">Pick the days you want lunch delivered. Each day you choose a dish from the lunch menu, and you pay once at the end of the month.</div>' +
        '<div class="row"><button class="btn ghost" data-act="lmonth" data-v="-1"' + (m <= cur ? ' disabled' : '') + ' aria-label="Previous month">‹</button><span class="bold">' + monthName(m) + '</span><button class="btn ghost" data-act="lmonth" data-v="1"' + (m > cur ? ' disabled' : '') + ' aria-label="Next month">›</button></div>' +
        cal +
        '<div class="pills"><button class="btn ghost" data-act="lweekdays">All weekdays</button><button class="btn ghost" data-act="lclear">Clear month</button></div>' +
        '<div class="field"><label for="lspot">Deliver lunch to</label><select id="lspot" data-change="lspot">' + S.spots.map((x) => '<option' + (x.name === S.lunchSpot ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></div>' +
        '<div class="pills">' + (upcoming.length || bookedToday() ? '<button class="btn ghost" data-act="subdone">Back</button>' : '') + '<button class="btn primary" data-act="savelunch">Save ' + futSel.length + ' day' + (futSel.length === 1 ? '' : 's') + ' in ' + monthName(m).split(' ')[0] + '</button></div></div>';
    }
    html += '<div class="card"><div class="row"><span class="bold">' + monthName(cur) + ' bill</span><span class="stat" style="font-size:22px">' + rs(amt) + '</span></div>' +
      '<div class="small muted">' + mOrders.length + ' lunch' + (mOrders.length === 1 ? '' : 'es') + ' so far · each lunch is priced by the dish you choose</div>' +
      (bill && bill.paid ? '<span class="chip c-delivered" style="align-self:flex-start">Paid</span>' : (amt > 0 ? upiBox(amt, 'billshot', cur) + '<div class="small muted">Or pay the canteen in cash; they\'ll mark it paid.</div>' : '')) + '</div>';
    return html;
  }

  // ----- vendor -----
  function vendorQueue() {
    const open = S.orders.filter((o) => ['new', 'accepted', 'preparing', 'ready'].includes(o.status));
    let html = (menuOpenToday() ? '' : '<div class="card new-order"><div class="bold">Today\'s menu isn\'t open yet</div><div class="small muted">Staff can\'t order until you set it.</div><button class="btn primary" data-act="tab" data-v="vmenu">Set today\'s menu</button></div>') + '<div class="row"><span class="small muted">Live orders, oldest first</span>' +
      (S.sound ? '<button class="chip c-ready chip-btn" data-act="soundoff" aria-pressed="true">' + icon('bell', 16) + ' Alerts on</button>' : (S.alertsWanted ? '<span class="chip c-new">' + icon('bell', 16) + ' Tap anywhere to start alerts</span>' : '<button class="btn primary" data-act="sound">Turn on alerts</button>')) + '</div>' +
      '<div class="row wrap" style="justify-content:flex-start"><button class="btn ghost" data-act="voice">' + (S.voice ? 'Voice: on' : 'Voice: off') + '</button><button class="btn ghost" data-act="lang">' + (S.lang === 'hi' ? 'भाषा: हिंदी' : 'Language: English') + '</button><button class="btn ghost" data-act="testalert">Test alert</button></div>';
    const doneList = S.orders.filter((o) => !['new', 'accepted', 'preparing', 'ready'].includes(o.status));
    html += '<button class="btn primary" data-act="phoneorder">' + icon('plus', 18) + ' Phone order</button>';
    html += '<div class="pills"><button class="btn' + (S.qview === 'open' ? ' on' : ' ghost') + '" data-act="qview" data-v="open">Open (' + open.length + ')</button><button class="btn' + (S.qview === 'done' ? ' on' : ' ghost') + '" data-act="qview" data-v="done">Done today (' + doneList.length + ')</button></div>';
    if (S.qview === 'done') return html + vendorDone(doneList);
    if (!open.length) return html + '<div class="center muted">No open orders. New ones appear here automatically.</div>';
    return html + open.map((o) => {
      const rej = S.rejecting === o.id;
      const dl = dueInfo(o);
      return '<div id="ord-' + o.id + '" class="card' + (o.status === 'new' ? ' new-order' : '') + (dl && dl.kind === 'late' ? ' is-late' : '') + '">' +
        '<div class="row"><div><span class="token">#' + o.token + '</span> <b>' + esc(o.customer_name) + '</b>' + phoneTag(o) + '</div><span class="chip c-' + o.status + '">' + VSTATUS[o.status] + '</span></div>' +
        (dl ? '<div class="row" style="justify-content:flex-start">' + dueChip(o) + '</div>' : '') +
        '<div class="bold" style="font-weight:500">' + esc(itemsText(o.items)) + '</div>' +
        (o.note ? '<div class="note">Note: ' + esc(o.note) + '</div>' : '') +
        '<div class="small muted row wrap" style="justify-content:flex-start;gap:4px 12px"><span>Ordered ' + timeOf(o.created_at) + '</span><b style="color:var(--ink)">' + (o.deliver_at ? 'Deliver at ' + esc(fmtHM(o.deliver_at)) : 'Deliver now') + '</b><span>' + esc(o.spot) + '</span><span>' + vPay(o) + ' ' + rs(o.total) + '</span></div>' +
        (o.is_lunch ? '<span class="chip c-accepted" style="align-self:flex-start">Lunch subscription</span>' : '') +
        (o.pay === 'upi' && o.screenshot_path ? '<div class="pills"><button class="btn ghost" data-act="viewshot" data-id="' + o.id + '">' + (S.shotUrls[o.id] ? 'Hide screenshot' : 'View screenshot') + '</button>' +
          '<button class="btn ' + (o.paid ? 'ok' : '') + '" style="' + (o.paid ? '' : 'border-color:var(--ok);color:var(--ok)') + '" data-act="paid" data-id="' + o.id + '">' + (o.paid ? 'Paid' : 'Mark paid') + '</button></div>' +
          (S.shotUrls[o.id] ? '<img class="shot" alt="Payment screenshot from ' + esc(o.customer_name) + '" src="' + esc(S.shotUrls[o.id]) + '">' : '') :
          (o.pay !== 'monthly' && !o.paid && o.status !== 'ready' ? '<button class="btn" style="border-color:var(--ok);color:var(--ok)" data-act="paid" data-id="' + o.id + '">Mark paid</button>' : '')) +
        (o.status === 'new' && !rej ? '<div class="pills"><button class="btn bad" data-act="reject" data-id="' + o.id + '">Reject</button><button class="btn ok" style="flex:2" data-act="accept" data-id="' + o.id + '">Accept</button></div>' : '') +
        (rej ? '<div class="small bold">Why? Staff will see this reason.</div><div class="pills">' + REASONS.map((r, k) => '<button class="btn ghost" data-act="rejectwhy" data-id="' + o.id + '" data-v="' + k + '">' + r + '</button>').join('') + '<button class="btn ghost" data-act="rejectno">Back</button></div>' : '') +
        (o.status === 'ready' ? (o.pay === 'monthly' || o.paid
            ? '<button class="btn ok" data-act="deliver" data-id="' + o.id + '" data-v="0">Delivered</button>'
            : '<div class="pills"><button class="btn ok" data-act="deliver" data-id="' + o.id + '" data-v="1">Delivered &amp; paid</button><button class="btn ghost" data-act="deliver" data-id="' + o.id + '" data-v="0">Delivered, pay later</button></div>')
          : (NEXT[o.status] ? '<button class="btn primary" data-act="next" data-id="' + o.id + '">' + NEXT[o.status][1] + '</button>' : '')) +
        '</div>';
    }).join('');
  }
  function payState(o) {
    if (o.status === 'rejected' || o.status === 'cancelled') return ['—', 'c-cancelled'];
    if (o.pay === 'monthly') return ['Monthly bill', 'c-accepted'];
    if (o.paid) return [(o.pay === 'upi' ? 'UPI' : 'Cash') + ' paid', 'c-delivered'];
    return [(o.pay === 'upi' ? 'UPI' : 'Cash') + ' unpaid', 'c-new'];
  }
  const phoneTag = (o) => o.source === 'phone' ? ' <span class="chip c-phone">' + icon('phone', 14) + ' Phone</span>' : '';
  function txRow(o, actions) {
    const ps = payState(o), dead = o.status === 'rejected' || o.status === 'cancelled';
    return '<div class="card" style="gap:6px' + (dead ? ';opacity:.6' : '') + '"><div class="row"><span><span class="token" style="font-size:18px">#' + o.token + '</span> <b>' + esc(o.customer_name) + '</b>' + phoneTag(o) + '</span><b>' + rs(o.total) + '</b></div>' +
      '<div class="small">' + esc(itemsText(o.items)) + '</div>' +
      '<div class="row wrap" style="justify-content:flex-start;gap:6px"><span class="chip c-' + o.status + '">' + (o.status === 'delivered' ? 'Delivered' : (STATUS[o.status] || o.status)) + '</span><span class="chip ' + ps[1] + '">' + ps[0] + '</span><span class="small muted">' + timeOf(o.created_at) + ' · ' + esc(o.spot) + '</span></div>' +
      (o.status === 'rejected' && o.reject_reason ? '<div class="small muted">Reason: ' + esc(o.reject_reason) + '</div>' : '') +
      (actions && !dead && o.pay !== 'monthly' && !o.paid ? '<div class="pills">' + (o.screenshot_path ? '<button class="btn ghost" data-act="viewshot3" data-id="' + o.id + '">' + (S.shotUrls[o.id] ? 'Hide screenshot' : 'View screenshot') + '</button>' : '') + '<button class="btn ok" data-act="paid2" data-id="' + o.id + '">Mark paid</button></div>' : '') +
      (S.shotUrls[o.id] ? '<img class="shot" alt="Payment screenshot" src="' + esc(S.shotUrls[o.id]) + '">' : '') + '</div>';
  }
  function vendorDone(list) {
    if (!list.length) return '<div class="center muted">No delivered orders yet today.</div>';
    const del = list.filter((o) => o.status === 'delivered').slice().reverse(), dead = list.filter((o) => o.status !== 'delivered');
    return (del.length ? '<h3>Delivered (' + del.length + ')</h3>' + del.map((o) => txRow(o, true)).join('') : '') +
      (dead ? (dead.length ? '<h3>Rejected or cancelled (' + dead.length + ')</h3>' + dead.map((o) => txRow(o, false)).join('') : '') : '');
  }
  function vPay(o) {
    if (o.pay === 'monthly') return 'Monthly bill';
    if (o.paid) return (o.pay === 'upi' ? 'UPI' : 'Cash') + ' paid';
    return o.pay === 'upi' ? (o.screenshot_path ? 'UPI screenshot sent' : 'UPI, pay later') : 'Cash';
  }
  function vendorKitchen() {
    const t = {};
    S.orders.filter((o) => o.status === 'accepted' || o.status === 'preparing').forEach((o) => o.items.forEach((i) => { t[i.name] = (t[i.name] || 0) + i.qty; }));
    const rows = Object.keys(t).sort((a, b) => t[b] - t[a]);
    if (!rows.length) return '<div class="center muted">Nothing to prepare right now.</div>';
    return '<div class="card"><div class="small muted">Everything to make for accepted orders</div>' +
      rows.map((n) => '<div class="row" style="border-bottom:1px solid var(--soft);padding-bottom:8px"><span style="font-size:17px">' + esc(n) + '</span><span class="stat" style="color:var(--brand);font-size:26px">' + t[n] + '</span></div>').join('') + '</div>';
  }
  function vendorDelivery() {
    const g = {};
    S.orders.filter((o) => o.status === 'ready').forEach((o) => { (g[o.spot] = g[o.spot] || []).push(o); });
    const spots = Object.keys(g);
    if (!spots.length) return '<div class="center muted">Nothing ready to deliver yet.</div>';
    return spots.map((sp) => '<div class="card"><div class="row"><h2 style="margin:0">' + esc(sp) + '</h2><span class="small muted">' + g[sp].length + ' order' + (g[sp].length > 1 ? 's' : '') + '</span></div>' +
      g[sp].map((o) => '<div class="row small"><span>#' + o.token + ' ' + esc(o.customer_name) + ' — ' + esc(itemsText(o.items)) + '</span><b style="white-space:nowrap">' + (o.pay === 'monthly' ? 'Monthly ' : o.paid ? 'Paid ' : o.pay === 'upi' ? 'UPI, unpaid ' : 'Collect ') + rs(o.total) + '</b></div>').join('') +
      '<button class="btn ok" data-act="deliverall" data-v="' + esc(sp) + '">Mark all delivered</button></div>').join('');
  }
  function lastDayIds() {
    const past = S.menu.filter((m) => m.active && m.available_on && m.available_on < today()).map((m) => m.available_on).sort();
    const last = past[past.length - 1];
    return last ? S.menu.filter((m) => m.active && m.available_on === last).map((m) => m.id) : [];
  }
  // ----- canteen: phone order ("Order for") -----
  const poBlank = () => ({ who: null, q: '', cart: {}, pay: 'cash', note: '', spot: (S.spots[0] || {}).name || '' });
  const capName = (x) => x.trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|\s|-|\.)\S/g, (c) => c.toUpperCase());
  function poMatches(q) {
    const t = q.trim().toLowerCase(); if (!t) return [];
    const hit = (n) => { n = (n || '').toLowerCase(); return n.startsWith(t) || n.split(/\s+/).some((w) => w.startsWith(t)); };
    const mem = S.people.filter((p) => p.name && hit(p.name)).map((p) => ({ k: 'u', id: p.id, name: p.name, sub: p.role === 'staff' ? 'App member' : p.role === 'vendor' ? 'Canteen' : 'Admin' }));
    const cus = (S.phoneCustomers || []).filter((c) => hit(c.name)).map((c) => ({ k: 'c', id: c.id, name: c.name, sub: 'Phone customer' }));
    return mem.concat(cus).slice(0, 6);
  }
  function poSuggest() {
    const q = S.po.q, m = poMatches(q);
    if (!q.trim()) return '';
    const exact = m.some((x) => x.name.toLowerCase() === q.trim().toLowerCase());
    return '<div class="po-sug" role="list">' + m.map((x) => '<button class="po-sg" role="listitem" data-act="popick" data-k="' + x.k + '" data-id="' + x.id + '"><span>' + esc(x.name) + '</span><small>' + x.sub + '</small></button>').join('') +
      (exact ? '' : '<button class="po-sg po-new" role="listitem" data-act="popick" data-k="n"><span>+ Add "' + esc(capName(q)) + '" as new</span><small>Not in the list</small></button>') + '</div>';
  }
  function vendorPhone() {
    const P = S.po || (S.po = poBlank());
    const items = S.menu.filter((m) => m.active);
    const list = items.filter(isAvail).length ? items.filter(isAvail) : items;
    const ids = Object.keys(P.cart).filter((k) => P.cart[k] > 0);
    const tot = ids.reduce((a, k) => { const m = S.menu.find((x) => x.id === Number(k)); return a + (m ? m.price * P.cart[k] : 0); }, 0);
    let html = '<div class="row"><button class="btn ghost" data-act="pocancel">' + icon('back', 18) + ' Back to orders</button></div>' +
      '<div class="card"><h2 class="card-h"><span class="cat-ico cat-amber">' + icon('users', 18) + '</span>Order for</h2>';
    if (P.who) {
      html += '<div class="row" style="justify-content:flex-start"><span class="po-chip' + (P.who.k === 'n' ? ' po-nw' : '') + '">' + esc(P.who.name) + (P.who.k === 'n' ? ' · new' : '') +
        '<button data-act="poclear" aria-label="Change who the order is for">' + icon('x', 16) + '</button></span></div>' +
        (P.who.k === 'n' ? '<div class="small" style="color:#92400E">This name is saved, so it shows up next time.</div>' : P.who.k === 'u' ? '<div class="small muted">Also shows in their own "My orders".</div>' : '');
    } else {
      html += '<input id="poq" type="text" autocomplete="off" placeholder="Type a name, e.g. Kiran" aria-label="Order for: type a name" value="' + esc(P.q) + '"><div id="posug">' + poSuggest() + '</div>';
    }
    html += '</div><div class="card"><h2 class="card-h"><span class="cat-ico cat-orange">' + icon('food', 18) + '</span>Items</h2>' +
      (items.filter(isAvail).length ? '' : '<div class="small muted">Today\'s menu isn\'t open, so all items are shown.</div>') +
      '<div class="po-grid">' + list.map((m) => { const q = P.cart[m.id] || 0; return '<button class="po-tile' + (q ? ' on' : '') + '" data-act="poadd" data-id="' + m.id + '" aria-label="Add ' + esc(m.name) + (q ? ', ' + q + ' added' : '') + '">' + esc(m.name) + '<small>' + rs(m.price) + '</small>' + (q ? '<span class="po-q">' + q + '</span>' : '') + '</button>'; }).join('') + '</div>' +
      ids.map((k) => { const m = S.menu.find((x) => x.id === Number(k)); return m ? '<div class="row po-line"><span>' + esc(m.name) + ' <span class="small muted">' + rs(m.price * P.cart[k]) + '</span></span><span class="qty"><button class="btn ghost" data-act="posub" data-id="' + m.id + '" aria-label="One less ' + esc(m.name) + '">−</button><b>' + P.cart[k] + '</b><button class="btn ghost" data-act="poadd" data-id="' + m.id + '" aria-label="One more ' + esc(m.name) + '">+</button></span></div>' : ''; }).join('') +
      '</div><div class="card"><div class="field"><label for="pospot">Deliver to</label><select id="pospot" data-change="pospot">' +
      S.spots.map((s) => '<option' + (s.name === P.spot ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></div>' +
      '<div class="field"><span class="bold small">Payment</span><div class="pills" role="group" aria-label="Payment">' +
      [['cash', 'Cash'], ['upi', 'UPI']].map((p) => '<button class="btn' + (P.pay === p[0] ? ' on' : ' ghost') + '" data-act="popay" data-v="' + p[0] + '" aria-pressed="' + (P.pay === p[0]) + '">' + p[1] + '</button>').join('') + '</div>' +
      '<div class="small muted">Mark it paid when you deliver, or choose "Delivered, pay later".</div></div>' +
      '<div class="field"><label for="ponote">Note (optional)</label><input id="ponote" type="text" maxlength="200" placeholder="Less sugar" value="' + esc(P.note) + '"></div></div>' +
      '<div style="height:70px"></div><div class="float"><button class="btn ok big" data-act="poplace"><span>Place phone order</span><span>' + rs(tot) + '</span></button></div>';
    return html;
  }
  async function loadPhoneCustomers() {
    const r = await sb.from('phone_customers').select('id,name').order('name');
    S.phoneCustomers = r.error ? [] : (r.data || []);
  }

  // ----- WhatsApp message for today's menu -----
  const ORDER_LINK = /^https:/.test(location.origin) ? location.origin : 'https://foodsters.vercel.app';
  function menuMessage() {
    const items = S.menu.filter(isAvail);
    const h = Number(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false }));
    const hello = h < 12 ? 'Good morning' : h < 16 ? 'Good afternoon' : 'Good evening';
    const day = new Date(today() + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    let cat = null, body = '';
    items.forEach((m) => {
      if (m.category !== cat) { cat = m.category; body += '\n*' + (cat || 'Menu') + '*\n'; }
      body += '• ' + m.name + ' – ₹' + m.price + '\n';
    });
    return '🍽️ *Foodster\'s – Today\'s Menu*\n📅 ' + day + '\n\n' + hello + ', everyone! 😊 Here\'s what\'s fresh from the canteen today:\n' + body +
      '\n🛵 We deliver to your staff room or spot.\n💳 Pay by cash or UPI.\n\n👉 *Order here:* ' + ORDER_LINK + '\n\nThank you! 🙏\n– Foodster\'s Canteen';
  }
  function shareCard() {
    const msg = menuMessage();
    return '<div class="card share-card' + (S.justOpened ? ' new-order' : '') + '"><h2 class="card-h"><span class="cat-ico cat-green">' + icon('bell', 18) + '</span>Share today\'s menu on WhatsApp</h2>' +
      '<div class="small muted">' + (S.justOpened ? 'Menu is open! ' : '') + 'Copy this message and paste it in the school WhatsApp group. The order link is included.</div>' +
      '<textarea id="sharemsg" readonly rows="9" aria-label="WhatsApp message">' + esc(msg) + '</textarea>' +
      '<div class="pills"><button class="btn primary" data-act="copymenu">Copy message</button><a class="btn ok" href="https://wa.me/?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">Open WhatsApp</a></div></div>';
  }
  function vendorMenu() {
    const items = S.menu.filter((m) => m.active);
    if (!items.length) return '<div class="center muted">No menu items yet. The admin adds them.</div>';
    const open = menuOpenToday();
    if (!S.pick) S.pick = new Set(open ? items.filter(isAvail).map((m) => m.id) : lastDayIds());
    const n = S.pick.size;
    let html = (open ? shareCard() : '') + (open
      ? '<div class="note ok-note">Today\'s menu is open. Untick anything that runs out, then tap Update.</div>'
      : '<div class="card new-order"><div class="bold" style="font-size:17px">Good morning! Set today\'s menu</div><div class="small muted">Staff can\'t order until you open it. Tick what you\'re making today.</div></div>');
    html += '<div class="row wrap" style="justify-content:flex-start"><button class="btn ghost" data-act="picklast">Same as last time</button><button class="btn ghost" data-act="pickall">Select all</button><button class="btn ghost" data-act="picknone">Clear</button></div>';
    let cat = null; html += '<div class="card">';
    items.forEach((m) => {
      if (m.category !== cat) { cat = m.category; html += '<div class="small muted bold" style="margin-top:6px">' + esc(cat) + '</div>'; }
      const on = S.pick.has(m.id);
      if (S.editItem === m.id) {
        html += '<div class="edit-item"><div class="grid2"><input id="eni" type="text" value="' + esc(m.name) + '" aria-label="Item name"><input id="enp" type="number" min="0" inputmode="numeric" value="' + m.price + '" aria-label="Price in rupees"></div>' +
          '<div class="row"><button class="btn ghost" data-act="vedit" data-id="">Cancel</button><button class="btn primary" data-act="vsaveitem" data-id="' + m.id + '">Save</button></div></div>';
        return;
      }
      html += '<div class="row menu-row"><label class="row grow" style="cursor:pointer"><span><span style="font-weight:500">' + esc(m.name) + '</span> <span class="small muted">' + rs(m.price) + '</span></span>' +
        '<input type="checkbox" data-change="pick" data-id="' + m.id + '"' + (on ? ' checked' : '') + ' style="width:24px;height:24px;min-height:0"></label>' +
        '<button class="btn ghost edit-btn" data-act="vedit" data-id="' + m.id + '" aria-label="Edit ' + esc(m.name) + '">Edit</button></div>';
    });
    const cats = Array.from(new Set(S.menu.map((m) => m.category).filter(Boolean)));
    html += '</div><div class="card"><div class="bold">Add a new item</div><div class="small muted">It goes on today\'s menu straight away and stays in the list for later days.</div>' +
      '<div class="grid2"><input id="vni" type="text" placeholder="Item name" aria-label="New item name"><input id="vnp" type="number" min="0" inputmode="numeric" placeholder="Price ₹" aria-label="Price"></div>' +
      '<input id="vnc" type="text" list="vcats" placeholder="Category, e.g. Snacks or Lunch" aria-label="Category"><datalist id="vcats">' + cats.map((c) => '<option value="' + esc(c) + '">').join('') + '</datalist>' +
      '<button class="btn primary" data-act="vadditem">Add to today\'s menu</button></div>';
    html += '<div style="height:70px"></div><div class="float"><button class="btn ok big" data-act="savemenu"><span>' + (open ? 'Update today\'s menu' : 'Open today\'s menu') + '</span><span>' + n + ' item' + (n === 1 ? '' : 's') + '</span></button></div>';
    return html;
  }
  function vendorToday() {
    const done = S.orders.filter((o) => o.status === 'delivered');
    const sum = (l) => l.reduce((a, o) => a + o.total, 0);
    const sold = {}; done.forEach((o) => o.items.forEach((i) => { sold[i.name] = (sold[i.name] || 0) + i.qty; }));
    const top = Object.keys(sold).sort((a, b) => sold[b] - sold[a]).slice(0, 8);
    const rej = S.orders.filter((o) => o.status === 'rejected' || o.status === 'cancelled').length;
    const unpaid = done.filter((o) => o.pay === 'upi' && !o.paid).length;
    return '<div class="grid2">' +
      [['Orders delivered', done.length], ['Total sales', rs(sum(done))], ['Cash', rs(sum(done.filter((o) => o.pay === 'cash')))], ['UPI', rs(sum(done.filter((o) => o.pay === 'upi')))]]
        .map((s) => '<div class="card"><div class="small muted">' + s[0] + '</div><div class="stat">' + s[1] + '</div></div>').join('') + '</div>' +
      (unpaid ? '<div class="note">' + unpaid + ' delivered UPI order' + (unpaid > 1 ? 's are' : ' is') + ' not marked paid yet.</div>' : '') +
      '<div class="card"><div class="bold">Best sellers today</div>' + (top.length ? top.map((n) => '<div class="row small"><span>' + esc(n) + '</span><b>' + sold[n] + ' sold</b></div>').join('') : '<div class="small muted">No deliveries yet.</div>') + '</div>' +
      '<div class="small muted">Rejected or cancelled today: ' + rej + '</div>';
  }

  const personName = (id) => { const p = S.people.find((x) => x.id === id); return p ? (p.name || p.email) : 'Staff'; };
  function vendorLunch() {
    const t = today(), tm = tomorrow();
    const todays = S.lunchDays.filter((d) => d.day === t), tom = S.lunchDays.filter((d) => d.day === tm);
    const lo = {}; S.orders.filter((o) => o.is_lunch && liveOrder(o)).forEach((o) => { lo[o.user_id] = o; });
    const chosen = todays.filter((d) => lo[d.user_id]).length;
    let html = '<div class="grid2"><div class="card"><div class="small muted">Lunches today</div><div class="stat">' + todays.length + '</div><div class="small muted">' + chosen + ' dish' + (chosen === 1 ? '' : 'es') + ' chosen</div></div>' +
      '<div class="card"><div class="small muted">Booked for tomorrow</div><div class="stat">' + tom.length + '</div><div class="small muted">' + niceDate(tm) + '</div></div></div>';
    if (!todays.length) return html + '<div class="center muted">No subscription lunches today.</div>';
    const g = {}; todays.forEach((d) => { (g[d.spot] = g[d.spot] || []).push(d); });
    const dishCount = {}; Object.values(lo).forEach((o) => o.items.forEach((i) => { dishCount[i.name] = (dishCount[i.name] || 0) + i.qty; }));
    if (Object.keys(dishCount).length) html += '<div class="card"><div class="bold">Lunch dishes to make</div>' + Object.keys(dishCount).map((n) => '<div class="row"><span>' + esc(n) + '</span><b>' + dishCount[n] + '</b></div>').join('') + '</div>';
    return html + Object.keys(g).map((sp) => '<div class="card"><h2 style="margin:0">' + esc(sp) + '</h2>' +
      g[sp].map((d) => { const o = lo[d.user_id]; return '<div class="row small" style="border-bottom:1px solid var(--soft);padding-bottom:6px"><span style="font-weight:500">' + esc(personName(d.user_id)) + '</span>' +
        (o ? '<span>' + esc(itemsText(o.items)) + ' <span class="chip c-' + o.status + '">' + (VSTATUS[o.status] || o.status) + '</span></span>' : '<span class="chip c-new">Not chosen yet</span>') + '</div>'; }).join('') + '</div>').join('');
  }
  function addDays(d, n) { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  function dayAccounts(list) {
    const live = list.filter(liveOrder), del = live.filter((o) => o.status === 'delivered');
    const pick = (f) => { const l = live.filter(f); return [l.length, l.reduce((a, o) => a + o.total, 0)]; };
    return {
      placed: live.length, delivered: del.length, sales: del.reduce((a, o) => a + o.total, 0),
      cash: pick((o) => o.pay === 'cash' && o.paid), upi: pick((o) => o.pay === 'upi' && o.paid),
      unpaid: pick((o) => o.status === 'delivered' && o.pay !== 'monthly' && !o.paid),
      monthly: pick((o) => o.pay === 'monthly'),
      open: pick((o) => o.status !== 'delivered'),
      dead: list.length - live.length
    };
  }
  function vendorMoney() {
    const bm = S.billMonth || monthOf(today()), ad = S.accDate || today(), a = dayAccounts(S.accOrders);
    const box = (label, main, sub, tone) => '<div class="card" style="gap:2px' + (tone ? ';border:1px solid ' + tone : '') + '"><div class="small muted">' + label + '</div><div class="stat" style="font-size:24px">' + main + '</div>' + (sub ? '<div class="small muted">' + sub + '</div>' : '') + '</div>';
    let html = '<h3>Daily accounts</h3><div class="row" style="gap:8px"><button class="btn ghost" data-act="accday" data-v="-1" aria-label="Previous day">‹</button>' +
      '<input id="accd" type="date" data-change="accdate" value="' + ad + '" max="' + today() + '" style="flex:1" aria-label="Day">' +
      '<button class="btn ghost" data-act="accday" data-v="1" aria-label="Next day"' + (ad >= today() ? ' disabled' : '') + '>›</button></div>' +
      '<div class="small muted">' + (ad === today() ? 'Today' : niceDate(ad)) + ' · ' + a.placed + ' order' + (a.placed === 1 ? '' : 's') + ' placed, ' + a.delivered + ' delivered</div>' +
      '<div class="grid2">' +
      box('Total sales', rs(a.sales), a.delivered + ' delivered') +
      box('Cash received', rs(a.cash[1]), a.cash[0] + ' order' + (a.cash[0] === 1 ? '' : 's'), 'var(--tone-ok)') +
      box('UPI received', rs(a.upi[1]), a.upi[0] + ' order' + (a.upi[0] === 1 ? '' : 's'), 'var(--tone-ok)') +
      box('Unpaid', rs(a.unpaid[1]), a.unpaid[0] + ' order' + (a.unpaid[0] === 1 ? '' : 's'), a.unpaid[0] ? 'var(--tone-warn)' : '') +
      box('Monthly lunch', rs(a.monthly[1]), a.monthly[0] + ' lunch' + (a.monthly[0] === 1 ? '' : 'es')) +
      box('Not delivered yet', rs(a.open[1]), a.open[0] + ' open · ' + a.dead + ' rejected/cancelled') +
      '</div>' +
      '<div class="row wrap"><span class="bold">All transactions (' + S.accOrders.length + ')</span><button class="btn ghost" data-act="dayxl">Download day as Excel</button></div>' +
      (S.accOrders.length ? S.accOrders.slice().reverse().map((o) => txRow(o, true)).join('') : '<div class="small muted">No orders on this day.</div>');
    html += '<h3>Pending payments (' + S.unpaid.length + ')</h3>';
    html += S.unpaid.length ? S.unpaid.map((o) => '<div class="card"><div class="row"><span><b>' + esc(o.customer_name) + '</b> <span class="small muted">#' + o.token + ' · ' + (o.order_date === today() ? 'Today' : niceDate(o.order_date)) + '</span></span><b>' + rs(o.total) + '</b></div>' +
      '<div class="small muted">' + esc(itemsText(o.items)) + ' · ' + vPay(o) + '</div>' +
      '<div class="pills">' + (o.screenshot_path ? '<button class="btn ghost" data-act="viewshot2" data-id="' + o.id + '">' + (S.shotUrls[o.id] ? 'Hide screenshot' : 'View screenshot') + '</button>' : '') + '<button class="btn ok" data-act="paid2" data-id="' + o.id + '">Mark paid</button></div>' +
      (S.shotUrls[o.id] ? '<img class="shot" alt="Payment screenshot" src="' + esc(S.shotUrls[o.id]) + '">' : '') + '</div>').join('') : '<div class="small muted">Everyone has paid.</div>';
    const per = {};
    S.monthOrders.forEach((o) => { const p = per[o.user_id] = per[o.user_id] || { n: 0, amt: 0, days: 0, name: o.customer_name }; p.n++; p.amt += o.total; });
    S.monthDays.forEach((d) => { const p = per[d.user_id] = per[d.user_id] || { n: 0, amt: 0, days: 0, name: personName(d.user_id) }; p.days++; });
    html += '<h3>Monthly lunch bills</h3><div class="field"><label for="bm">Month</label><input id="bm" type="month" data-change="billmonth" value="' + bm + '"></div>';
    const ids = Object.keys(per);
    html += ids.length ? ids.map((id) => { const p = per[id], b = S.bills.find((x) => x.user_id === id), paid = !!(b && b.paid);
      if (!p.amt && !paid) return '<div class="card"><div class="row"><b>' + esc(p.name) + '</b><span class="small muted">Nothing due yet</span></div><div class="small muted">' + p.days + ' days booked · 0 lunches had</div></div>';
      return '<div class="card"><div class="row"><b>' + esc(p.name) + '</b><span class="chip ' + (paid ? 'c-delivered' : 'c-new') + '">' + (paid ? 'Paid' : 'Unpaid') + '</span></div>' +
        '<div class="row small"><span>' + p.days + ' days booked · ' + p.n + ' lunches had</span><b>' + rs(p.amt) + '</b></div>' +
        '<div class="pills">' + (b && b.screenshot_path ? '<button class="btn ghost" data-act="billshotview" data-id="' + id + '">' + (S.shotUrls['b' + id] ? 'Hide screenshot' : 'View screenshot') + '</button>' : '') +
        '<button class="btn ' + (paid ? 'ghost' : 'ok') + '" data-act="billpaid" data-id="' + id + '" data-v="' + (paid ? '0' : '1') + '">' + (paid ? 'Mark unpaid' : 'Mark paid') + '</button></div>' +
        (S.shotUrls['b' + id] ? '<img class="shot" alt="Bill payment screenshot" src="' + esc(S.shotUrls['b' + id]) + '">' : '') + '</div>'; }).join('') : '<div class="small muted">No lunch subscriptions this month.</div>';
    return html;
  }

  // ----- admin: free-plan usage meter -----
  const LIMITS = { db: 500 * 1048576, files: 1024 * 1048576, mau: 50000, mail: 500, vercelGB: 100, vercelReq: 1000000 };
  const fmtBytes = (b) => b >= 1073741824 ? (b / 1073741824).toFixed(2) + ' GB' : b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(0, Math.round(b / 1024)) + ' KB';
  const fmtNum = (n) => Number(n || 0).toLocaleString('en-IN');
  function meter(o) {
    const pct = Math.min(100, o.limit ? (o.used / o.limit) * 100 : 0);
    const tone = pct >= 85 ? 'bad' : pct >= 60 ? 'warn' : 'ok';
    const word = tone === 'bad' ? 'Action needed' : tone === 'warn' ? 'Keep an eye' : 'Plenty left';
    return '<div class="card usage"><div class="row"><div class="usage-t"><span class="cat-ico ' + o.cls + '">' + icon(o.ico, 18) + '</span><div><div class="bold">' + o.title + '</div><div class="small muted">' + o.svc + '</div></div></div><span class="chip u-' + tone + '">' + word + '</span></div>' +
      '<div class="usage-num"><b>' + o.usedTxt + '</b> used of ' + o.limitTxt + (o.est ? ' <span class="small muted">(estimate)</span>' : '') + '</div>' +
      '<div class="ubar" role="progressbar" aria-label="' + o.title + ' used" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct) + '"><span class="u-' + tone + '" style="width:' + Math.max(pct, 1.5).toFixed(1) + '%"></span></div>' +
      '<div class="row small"><span class="muted">' + o.leftTxt + ' left</span><b>' + (pct < 1 && pct > 0 ? '<1' : Math.round(pct)) + '%</b></div>' +
      (o.note ? '<div class="small muted">' + o.note + '</div>' : '') + '</div>';
  }
  function adminUsage() {
    const u = S.usage;
    if (!u) return '<div class="center muted">Checking usage…</div>';
    if (u.error) return '<div class="card"><div class="bold">Usage meter not set up yet</div><div class="small muted">Run <b>supabase/update-usage.sql</b> once in Supabase → SQL Editor, then tap Refresh.</div><button class="btn" data-act="usagerefresh">Refresh</button></div>';
    const opensPerUserMonth = 22 * 4, vercelBytes = (u.mau || 1) * opensPerUserMonth * (S.appBytes || 250000);
    const items = [
      { title: 'Database', svc: 'Supabase · orders, menu, people, bills', ico: 'list', cls: 'cat-sky', used: u.db_bytes, limit: LIMITS.db, usedTxt: fmtBytes(u.db_bytes), limitTxt: '500 MB', leftTxt: fmtBytes(LIMITS.db - u.db_bytes),
        note: 'Foodsters data itself is ' + fmtBytes(u.app_bytes) + ' (' + fmtNum(u.orders) + ' orders so far' + (u.oldest_order ? ', since ' + niceDate(u.oldest_order) : '') + '). The rest is Supabase\'s own system space.' },
      { title: 'Payment screenshots', svc: 'Supabase Storage', ico: 'download', cls: 'cat-green', used: u.files_bytes, limit: LIMITS.files, usedTxt: fmtBytes(u.files_bytes), limitTxt: '1 GB', leftTxt: fmtBytes(LIMITS.files - u.files_bytes),
        note: fmtNum(u.files_count) + ' screenshots. Ones older than 6 months are deleted automatically.' },
      { title: 'Active users this month', svc: 'Supabase Auth', ico: 'users', cls: 'cat-amber', used: u.mau, limit: LIMITS.mau, usedTxt: fmtNum(u.mau), limitTxt: '50,000', leftTxt: fmtNum(LIMITS.mau - u.mau), note: fmtNum(u.users) + ' people have an account in total.' },
      { title: 'Login emails today', svc: 'Gmail (foodsters007@gmail.com)', ico: 'bell', cls: 'cat-orange', used: u.logins_today, limit: LIMITS.mail, usedTxt: fmtNum(u.logins_today), limitTxt: '500 a day', leftTxt: fmtNum(LIMITS.mail - u.logins_today), est: true,
        note: 'Counted from today\'s sign-ins. Resets every 24 hours.' },
      { title: 'Website data sent', svc: 'Vercel · this month', ico: 'truck', cls: 'cat-rose', used: vercelBytes, limit: LIMITS.vercelGB * 1073741824, usedTxt: fmtBytes(vercelBytes), limitTxt: '100 GB a month', leftTxt: fmtBytes(LIMITS.vercelGB * 1073741824 - vercelBytes), est: true,
        note: 'Worked out from ' + fmtNum(u.mau) + ' active users opening the ' + fmtBytes(S.appBytes || 250000) + ' app about 4 times a school day. Exact figure: Vercel → Usage.' }
    ];
    const worst = Math.max.apply(null, items.map((i) => (i.used / i.limit) * 100));
    const head = worst >= 85
      ? '<div class="card u-banner u-bad-b"><div class="bold">Something is nearly full</div><div class="small">First download a backup (Settings → Download orders as Excel), then clear old screenshots below or ask me for a data clean-up.</div></div>'
      : worst >= 60 ? '<div class="card u-banner u-warn-b"><div class="bold">Getting fuller</div><div class="small">No action yet. Keep monthly Excel backups and check again next month.</div></div>'
        : '<div class="card u-banner u-ok-b"><div class="bold">Everything is well within the free plans</div><div class="small">Nothing to do. Check back once a month.</div></div>';
    return head + '<div class="row"><span class="small muted">Checked ' + timeOf(u.at) + '</span><button class="btn ghost" data-act="usagerefresh">' + icon('gear', 16) + ' Refresh</button></div>' +
      items.map(meter).join('') +
      '<div class="card"><div class="usage-t"><span class="cat-ico cat-stone">' + icon('list', 18) + '</span><div><div class="bold">Not measured here</div></div></div>' +
      '<div class="small"><b>Supabase data transfer</b> (5 GB a month): mostly screenshot views, so very low. Exact figure on the Supabase usage page.</div>' +
      '<div class="small"><b>Vercel requests</b> (1 million a month): far below. Exact figure on the Vercel dashboard → Usage.</div>' +
      '<div class="small"><b>GitHub</b>: the app is about ' + fmtBytes(S.appBytes || 250000) + ', far below any GitHub limit. Nothing to watch.</div>' +
      '<div class="pills"><a class="btn ghost" href="https://supabase.com/dashboard/project/' + ((window.FOODSTERS_CONFIG.SUPABASE_URL.match(/\/\/([a-z0-9]+)\./) || [])[1] || '') + '/usage" target="_blank" rel="noopener">Open Supabase usage</a><a class="btn ghost" href="https://vercel.com/dashboard" target="_blank" rel="noopener">Open Vercel</a></div></div>' +
      '<div class="card"><div class="bold">Free up space: clear payment screenshots</div><div class="small muted">Deletes the screenshot images only. Orders, totals and paid status stay.</div>' +
      '<div class="pills"><button class="btn ghost" data-act="clearshots" data-v="7">Older than 7 days</button><button class="btn ghost" data-act="clearshots" data-v="0">All screenshots</button></div></div>';
  }
  async function loadUsage() {
    const r = await sb.rpc('admin_usage');
    S.usage = r.error ? { error: r.error.message } : Object.assign({ at: new Date().toISOString() }, r.data);
    if (!S.appBytes) {
      try {
        const sizes = await Promise.all(['index.html', 'app.js', 'styles.css'].map((f) => fetch(f, { cache: 'force-cache' }).then((x) => x.blob()).then((b) => b.size).catch(() => 0)));
        S.appBytes = sizes.reduce((a, b) => a + b, 0) + 60000;
      } catch (e) { S.appBytes = 250000; }
    }
  }

  // ----- admin -----
  function adminItems() {
    return importPreview() + '<div class="card"><h2 class="card-h"><span class="cat-ico cat-green">' + icon('list', 18) + '</span>Upload menu from Excel</h2><div class="small muted">Columns: <b>Item</b>, <b>Price</b>, <b>Category</b>. An optional sheet named <b>Spots</b> with a <b>Spot</b> column sets the delivery spots. <b>Uploading replaces the whole menu</b>: items (and spots) not in the file are removed. You\'ll see a preview first.</div>' +
      '<div class="row wrap"><a class="btn ghost" href="menu-template.xlsx" download style="display:flex;align-items:center;text-decoration:none">Download template</a>' +
      '<label class="btn primary" for="xl" style="display:flex;align-items:center">Upload Excel file</label><input id="xl" type="file" accept=".xlsx,.xls,.csv" data-change="excel" style="display:none"></div></div>' +
      '<div class="card"><h2 class="card-h"><span class="cat-ico cat-orange">' + icon('food', 18) + '</span>Add one item</h2><div class="grid2"><input id="ni" type="text" placeholder="Item name" aria-label="Item name"><input id="np" type="number" min="0" placeholder="Price ₹" aria-label="Price"></div>' +
      '<input id="nc" type="text" placeholder="Category, e.g. Snacks" aria-label="Category"><button class="btn primary" data-act="additem">Add item</button></div>' +
      '<h3>All items (' + S.menu.length + ')</h3>' +
      S.menu.map((m) => { const lk = catLook(m.category); return '<div class="card" style="' + (m.active ? '' : 'opacity:.6') + '"><div class="row" style="justify-content:flex-start"><span class="item-ico ' + lk.cls + '" aria-hidden="true">' + icon(lk.ico, 22) + '</span><span class="bold">' + esc(m.name) + '</span><span class="price" style="margin-left:auto">' + rs(m.price) + '</span></div><div class="grid2"><input type="text" value="' + esc(m.name) + '" data-item="' + m.id + '" data-k="name" aria-label="Name"><input type="number" min="0" value="' + m.price + '" data-item="' + m.id + '" data-k="price" aria-label="Price"></div>' +
        '<input type="text" value="' + esc(m.category) + '" data-item="' + m.id + '" data-k="category" aria-label="Category">' +
        '<div class="row wrap"><button class="btn" data-act="saveitem" data-id="' + m.id + '">Save</button><button class="btn ghost" data-act="toggleitem" data-id="' + m.id + '">' + (m.active ? 'Hide from menu' : 'Show on menu') + '</button><button class="btn bad" data-act="delitem" data-id="' + m.id + '">Delete</button></div></div>'; }).join('');
  }
  function adminSpots() {
    return '<div class="card"><h2 class="card-h"><span class="cat-ico cat-sky">' + icon('pin', 18) + '</span>Delivery spots</h2><div class="row"><input id="ns" type="text" placeholder="e.g. Staff Room" aria-label="New spot"><button class="btn primary" data-act="addspot">Add</button></div>' +
      S.spots.map((s) => '<div class="row" style="border-bottom:1px solid var(--soft);padding-bottom:6px"><span>' + esc(s.name) + '</span><button class="btn bad" data-act="delspot" data-id="' + s.id + '">Remove</button></div>').join('') + '</div>';
  }
  function adminSettings() {
    return '<div class="card"><h2 class="card-h"><span class="cat-ico cat-amber">' + icon('gear', 18) + '</span>Canteen settings</h2><div class="field"><label for="upi">Canteen UPI ID</label><input id="upi" type="text" value="' + esc(upiId()) + '" placeholder="e.g. canteen@okaxis"></div>' +
      '<div class="small muted">Leave empty to use the canteen\'s Paytm UPI (' + DEFAULT_UPI + ').</div>' +
      '<button class="btn primary" data-act="savesettings">Save</button><div class="small muted">App version: ' + APP_VERSION + '</div></div>' +
      '<div class="card"><h2 class="card-h"><span class="cat-ico cat-green">' + icon('list', 18) + '</span>Download orders as Excel</h2><div class="small muted">Keep a monthly copy in your Drive as a backup. Payment screenshots are deleted automatically after 6 months; order records stay.</div>' +
      '<div class="field"><label for="xm">Month</label><input id="xm" type="month" value="' + today().slice(0, 7) + '"></div>' +
      '<button class="btn primary" data-act="exportxl">Download Excel</button></div>';
  }
  function adminPeople() {
    return '<div class="small muted">Everyone who has signed in. Set the canteen person to <b>vendor</b>.</div>' +
      S.people.map((p) => '<div class="card"><div class="row"><div><div class="bold">' + esc(p.name || '(no name yet)') + '</div><div class="small muted" style="word-break:break-all">' + esc(p.email) + '</div></div>' +
        '<select style="width:auto" aria-label="Role for ' + esc(p.name || p.email) + '" data-change="role" data-id="' + p.id + '"' + (p.id === S.profile.id ? ' disabled' : '') + '>' + ['staff', 'vendor', 'admin'].map((r) => '<option' + (p.role === r ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></div></div>').join('');
  }

  // ---------- render ----------
  const TABS = {
    staff: [['menu', 'Menu'], ['lunch', 'Subscription'], ['orders', 'My orders']],
    vendor: [['queue', 'Orders'], ['kitchen', 'Kitchen'], ['delivery', 'Delivery'], ['vlunch', 'Subscribers'], ['money', 'Money'], ['vmenu', 'Menu']],
    admin: [['items', 'Items'], ['spots', 'Spots'], ['settings', 'Settings'], ['people', 'People'], ['usage', 'Usage']]
  };
  function render() {
    if (!S.session) { app.innerHTML = viewLogin(); return; }
    if (!S.profile) { app.innerHTML = '<div class="center muted">Loading…</div>'; return; }
    if (!S.profile.name) { app.innerHTML = viewName(); return; }
    const tabs = TABS[S.mode];
    if (!S.tab || (!tabs.some((t) => t[0] === S.tab) && S.tab !== 'cart' && !(S.tab === 'phone' && S.mode === 'vendor'))) S.tab = tabs[0][0];
    const V = { menu: staffMenu, cart: staffCart, orders: staffOrders, queue: vendorQueue, kitchen: vendorKitchen, delivery: vendorDelivery, vmenu: vendorMenu, today: vendorToday, lunch: staffLunch, vlunch: vendorLunch, money: vendorMoney, items: adminItems, usage: adminUsage, phone: vendorPhone, spots: adminSpots, settings: adminSettings, people: adminPeople };
    const y = window.scrollY;
    app.innerHTML = header(S.mode === 'vendor') + '<main class="main">' + (S.mode === 'vendor' && S.tab !== 'phone' ? dueBanner() : '') + V[S.tab]() + '</main>' + (S.tab === 'cart' || S.tab === 'phone' ? '' : tabbar(tabs)) +
      (S.anim ? '<div class="anim-overlay" data-act="closeanim" role="status">' + animBlock(S.anim.kind, true) + (S.anim.token ? '<div class="token" style="margin-top:4px">Token #' + S.anim.token + '</div>' : '') + '</div>' : '');
    window.scrollTo(0, y);
  }

  // ---------- actions ----------
  const byId = (arr, id) => arr.find((x) => String(x.id) === String(id));
  async function setOrder(id, patch) {
    const { error } = await sb.from('orders').update(Object.assign({ updated_at: new Date().toISOString() }, patch)).eq('id', id);
    if (error) throw error; await loadOrders(); render();
  }
  const A = {
    async login(d, again) {
      const em = again ? S.loginEmail : (document.getElementById('em').value || '').trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(em)) return toast('Please enter a valid email');
      S.busy = true; render();
      const { error } = await sb.auth.signInWithOtp({ email: em });
      S.busy = false;
      if (error) { render(); return fail(error); }
      S.otpSent = true; S.loginEmail = em; S.resendAt = Date.now() + 60000;
      setTimeout(render, 60500); render();
      if (again) toast('New code sent');
      const o = document.getElementById('otp'); if (o) o.focus();
    },
    resend() { if (S.resendAt > Date.now()) return toast('Please wait a minute before resending'); return A.login(null, true); },
    async verify() {
      const code = (document.getElementById('otp').value || '').replace(/\D/g, '');
      if (code.length < 6) return toast('Enter the code from your email');
      S.busy = true; render();
      const { error } = await sb.auth.verifyOtp({ email: S.loginEmail, token: code, type: 'email' });
      S.busy = false;
      if (error) { render(); return fail(new Error('Wrong or expired code. Try again or resend.')); }
      S.otpSent = false;
    },
    relogin() { S.otpSent = false; S.busy = false; render(); },
    async signout() { await sb.auth.signOut(); },
    async savename() {
      const cap = (x) => x.trim().replace(/\s+/g, ' ').replace(/(^|\s|-)\S/g, (c) => c.toUpperCase());
      const f = cap(document.getElementById('fn').value || ''), l = cap(document.getElementById('ln').value || '');
      const err = document.getElementById('nmerr');
      if (f.length < 2 || l.length < 1) { err.textContent = !f ? 'Enter your first name.' : 'Enter your last name too, so the canteen can tell people apart.'; (f.length < 2 ? document.getElementById('fn') : document.getElementById('ln')).focus(); return; }
      const n = f + ' ' + l;
      const { error } = await sb.from('profiles').update({ name: n }).eq('id', S.profile.id);
      if (error) return fail(error);
      S.profile.name = n; render();
    },
    tab(d) { S.tab = d.v; if (d.v === 'vmenu') S.pick = null; window.scrollTo(0, 0); render(); if (d.v === 'usage') { S.usage = null; render(); loadUsage().then(render).catch(fail); } },
    vedit(d) { S.editItem = d.id ? Number(d.id) : null; render(); const f = document.getElementById('eni'); if (f) f.focus(); },
    async vsaveitem(d) {
      const name = document.getElementById('eni').value.trim(), price = Number(document.getElementById('enp').value);
      if (!name) return toast('Enter the item name');
      if (!(price >= 0) || document.getElementById('enp').value === '') return toast('Enter a valid price');
      const { error } = await sb.rpc('vendor_edit_item', { p_id: Number(d.id), p_name: name, p_price: Math.round(price) });
      if (error) return fail(error);
      S.editItem = null; await loadCommon(); toast('Saved: ' + name + ' ' + rs(Math.round(price))); render();
    },
    async usagerefresh() { S.usage = null; render(); await loadUsage(); render(); },
    async clearshots(d) {
      const days = Number(d.v);
      if (!confirmSafe(days ? 'Delete screenshots older than ' + days + ' days?' : 'Delete ALL payment screenshots?')) return;
      try {
        const cut = new Date(Date.now() - days * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
        let q = sb.from('orders').select('id,screenshot_path').not('screenshot_path', 'is', null).limit(1000);
        if (days) q = q.lt('order_date', cut); else q = q.lte('order_date', today());
        const { data, error } = await q; if (error) throw error;
        const b = await sb.from('monthly_bills').select('user_id,month,screenshot_path').not('screenshot_path', 'is', null);
        const paths = data.map((o) => o.screenshot_path).concat(days ? [] : (b.data || []).map((x) => x.screenshot_path));
        if (!paths.length) { toast('No screenshots to clear'); return; }
        for (let i = 0; i < paths.length; i += 100) { const rm = await sb.storage.from('screenshots').remove(paths.slice(i, i + 100)); if (rm.error) throw rm.error; }
        if (data.length) { const up = await sb.from('orders').update({ screenshot_path: null }).in('id', data.map((o) => o.id)); if (up.error) throw up.error; }
        toast(paths.length + ' screenshot' + (paths.length === 1 ? '' : 's') + ' cleared');
        await loadUsage(); render();
      } catch (e) { fail(e); }
    },
    add(d) { S.cart[d.id] = (S.cart[d.id] || 0) + 1; saveCart(); render(); },
    sub(d) { S.cart[d.id] = Math.max(0, (S.cart[d.id] || 0) - 1); if (!S.cart[d.id]) delete S.cart[d.id]; saveCart(); render(); },
    when(d) { S.when = d.v; render(); },
    pay(d) { S.pay = d.v; render(); },
    copyupi() { navigator.clipboard && navigator.clipboard.writeText(upiId()).then(() => toast('UPI ID copied')); },
    async place() {
      const lines = cartLines(); if (!lines.length) return;
      if (!S.spot) return toast('Please choose where to deliver');
      S.busy = true; render();
      try {
        let path = null;
        if (S.pay === 'upi' && S.shotFile) {
          const blob = await compress(S.shotFile);
          path = S.session.user.id + '/' + Date.now() + '.jpg';
          const up = await sb.storage.from('screenshots').upload(path, blob, { contentType: 'image/jpeg' });
          if (up.error) throw up.error;
        }
        const { data, error } = await sb.rpc('place_order', {
          p_items: lines.map((l) => ({ id: l.m.id, qty: l.qty })), p_spot: S.spot,
          p_deliver_at: S.when === 'later' ? S.later : '', p_note: S.note, p_pay: S.pay, p_screenshot: path || ''
        });
        if (error) throw error;
        S.cart = {}; saveCart(); S.note = ''; S.shotFile = null; S.shotName = ''; S.when = 'now';
        S.tab = 'orders'; await loadOrders();
        showAnim('placed', data.token);
      } catch (e) { fail(e); }
      S.busy = false; render();
    },
    async cancel(d) { if (!confirmSafe('Cancel this order?')) return; const { error } = await sb.rpc('cancel_order', { p_id: Number(d.id) }); if (error) return fail(error); await loadOrders(); render(); },
    reorder(d) {
      const o = byId(S.orders, d.id); S.cart = {}; let miss = 0;
      o.items.forEach((i) => { const m = byId(S.menu, i.id); if (m && isAvail(m)) S.cart[m.id] = i.qty; else miss++; });
      saveCart(); if (o.spot && S.spots.some((s) => s.name === o.spot)) S.spot = o.spot;
      if (miss) toast(miss + ' item' + (miss > 1 ? 's are' : ' is') + ' not available today');
      S.tab = 'cart'; render();
    },
    sound() { S.alertsWanted = true; localStorage.setItem('fs_alerts', 'on'); startAlerts(); render(); },
    soundoff() { S.alertsWanted = false; S.sound = false; localStorage.setItem('fs_alerts', 'off'); clearInterval(remindT); if (window.speechSynthesis) speechSynthesis.cancel(); toast('Sound alerts off'); render(); },
    voice() { S.voice = !S.voice; localStorage.setItem('fs_voice', S.voice ? 'on' : 'off'); if (window.speechSynthesis) speechSynthesis.cancel(); render(); },
    lang() {
      S.lang = S.lang === 'hi' ? 'en' : 'hi'; localStorage.setItem('fs_lang', S.lang);
      if (window.speechSynthesis) { speechSynthesis.cancel(); if (S.lang === 'hi' && !speechSynthesis.getVoices().some((x) => /^hi/i.test(x.lang))) toast('No Hindi voice found on this device. Install Hindi in the phone\'s text-to-speech settings.'); }
      render();
    },
    testalert() {
      if (!S.sound) startAlerts();
      announce({ token: 24, customer_name: 'Priya', items: [{ qty: 2, name: 'Masala Chai' }, { qty: 1, name: 'Vada Pav' }], deliver_at: null, spot: 'Staff Room', note: '' });
      render();
    },
    accept(d) { return setOrder(d.id, { status: 'accepted' }); },
    deliver(d) { return setOrder(d.id, d.v === '1' ? { status: 'delivered', paid: true, paid_at: new Date().toISOString() } : { status: 'delivered' }).then(loadExtra).then(render); },
    async paid2(d) { const { error } = await sb.from('orders').update({ paid: true, paid_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', d.id); if (error) return fail(error); toast('Marked paid'); await loadOrders(); await loadExtra(); render(); },
    async viewshot2(d) {
      if (S.shotUrls[d.id]) { delete S.shotUrls[d.id]; return render(); }
      const o = byId(S.unpaid, d.id); if (!o || !o.screenshot_path) return toast('No screenshot');
      const { data, error } = await sb.storage.from('screenshots').createSignedUrl(o.screenshot_path, 600);
      if (error) return fail(error); S.shotUrls[d.id] = data.signedUrl; render();
    },
    async billshotview(d) {
      const k = 'b' + d.id; if (S.shotUrls[k]) { delete S.shotUrls[k]; return render(); }
      const b = S.bills.find((x) => x.user_id === d.id); if (!b || !b.screenshot_path) return toast('No screenshot');
      const { data, error } = await sb.storage.from('screenshots').createSignedUrl(b.screenshot_path, 600);
      if (error) return fail(error); S.shotUrls[k] = data.signedUrl; render();
    },
    async billpaid(d) {
      const { error } = await sb.rpc('set_bill_paid', { p_user: d.id, p_month: S.billMonth || monthOf(today()), p_paid: d.v === '1' });
      if (error) return fail(error); toast(d.v === '1' ? 'Bill marked paid' : 'Bill marked unpaid'); await loadExtra(); render();
    },
    subedit() { S.subEdit = true; S.lunchSel = null; S.lunchMonth = monthOf(today()); render(); },
    subdone() { S.subEdit = false; S.lunchSel = null; render(); },
    lweekdays() { const m = S.lunchMonth, t = today(); for (let d = 1; d <= daysIn(m); d++) { const ds = dayStr(m, d), wd = new Date(ds + 'T00:00:00Z').getUTCDay(); if (ds > t && wd !== 0 && wd !== 6) S.lunchSel.add(ds); } render(); },
    lclear() { Array.from(S.lunchSel).forEach((x) => { if (x > today()) S.lunchSel.delete(x); }); render(); },
    async lcancel(d) {
      if (!confirmSafe('Cancel lunch on ' + niceDate(d.v) + '?')) return;
      const m = monthOf(d.v), t = today(), spot = (S.lunchDays.find((x) => x.day === d.v) || {}).spot || S.spot;
      const keep = S.lunchDays.filter((x) => monthOf(x.day) === m && x.day > t && x.day !== d.v).map((x) => x.day);
      const { error } = await sb.rpc('set_lunch_days', { p_month: m, p_days: keep, p_spot: spot });
      if (error) return fail(error); await loadExtra(); toast('Lunch on ' + niceDate(d.v) + ' cancelled'); render();
    },
    async subcancel() {
      if (!confirmSafe('Cancel all upcoming lunch days?')) return;
      const t = today(), spot = (S.lunchDays.find((x) => x.day > t) || {}).spot || S.spot;
      const months = Array.from(new Set(S.lunchDays.filter((x) => x.day > t).map((x) => monthOf(x.day))));
      for (const m of months) { const { error } = await sb.rpc('set_lunch_days', { p_month: m, p_days: [], p_spot: spot }); if (error) return fail(error); }
      S.subEdit = false; S.lunchSel = null; await loadExtra(); toast('Subscription cancelled. Past lunches stay on your bill.'); render();
    },
    lday(d) { if (S.lunchSel.has(d.v)) S.lunchSel.delete(d.v); else S.lunchSel.add(d.v); render(); },
    lmonth(d) { S.lunchMonth = addMonths(S.lunchMonth, Number(d.v)); S.lunchSel = null; render(); },
    async savelunch() {
      const t = today(), m = S.lunchMonth;
      if (!S.lunchSpot) return toast('Choose where to deliver lunch');
      const days = Array.from(S.lunchSel).filter((x) => x > t && monthOf(x) === m);
      const { error } = await sb.rpc('set_lunch_days', { p_month: m, p_days: days, p_spot: S.lunchSpot });
      if (error) return fail(error);
      S.lunchSel = null; S.subEdit = false; await loadExtra(); toast('Lunch days saved'); render();
    },
    async lunchorder() {
      if (!S.lunchDish) return toast('Choose a dish');
      S.busy = true; render();
      const { data, error } = await sb.rpc('place_lunch_order', { p_item: S.lunchDish, p_note: '' });
      S.busy = false;
      if (error) { render(); return fail(error); }
      await loadOrders(); await loadExtra(); showAnim('placed', data.token);
    },
    closeanim() { S.anim = null; render(); },
    qview(d) { S.qview = d.v; render(); },
    async accday(d) { S.accDate = addDays(S.accDate || today(), Number(d.v)); if (S.accDate > today()) S.accDate = today(); S.shotUrls = {}; await loadExtra(); render(); },
    async viewshot3(d) {
      if (S.shotUrls[d.id]) { delete S.shotUrls[d.id]; return render(); }
      const o = byId(S.accOrders, d.id) || byId(S.orders, d.id); if (!o || !o.screenshot_path) return toast('No screenshot');
      const { data, error } = await sb.storage.from('screenshots').createSignedUrl(o.screenshot_path, 600);
      if (error) return fail(error); S.shotUrls[d.id] = data.signedUrl; render();
    },
    dayxl() {
      if (!window.XLSX) return toast('Excel tool still loading, try again');
      const ad = S.accDate || today(), a = dayAccounts(S.accOrders);
      if (!S.accOrders.length) return toast('No orders on this day');
      const rows = S.accOrders.map((o) => ({ Token: o.token, Time: timeOf(o.created_at), Name: o.customer_name, From: o.source === 'phone' ? 'Phone' : 'App', Items: itemsText(o.items), Amount: o.total,
        Payment: payLabel(o), Paid: o.pay === 'monthly' ? 'Monthly bill' : (o.paid ? 'Yes' : 'No'), Status: o.status === 'delivered' ? 'Delivered' : STATUS[o.status], Spot: o.spot, Note: o.note || '' }));
      const summary = [['Total sales (delivered)', a.sales], ['Cash received', a.cash[1]], ['UPI received', a.upi[1]], ['Unpaid', a.unpaid[1]], ['Monthly lunch', a.monthly[1]], ['Not delivered', a.open[1]], ['Orders placed', a.placed], ['Rejected/cancelled', a.dead]].map((r) => ({ Item: r[0], Value: r[1] }));
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(summary), 'Summary');
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(rows), 'Transactions');
      window.XLSX.writeFile(wb, 'Foodsters-' + ad + '.xlsx');
    },
    async vadditem() {
      const name = document.getElementById('vni').value.trim(), price = parseInt(document.getElementById('vnp').value, 10), cat = document.getElementById('vnc').value.trim();
      if (!name) return toast('Enter the item name');
      if (isNaN(price) || price < 0) return toast('Enter the price');
      const { data, error } = await sb.rpc('vendor_add_item', { p_name: name, p_price: price, p_category: cat });
      if (error) return fail(error);
      await loadCommon(); if (S.pick) S.pick.add(Number(data));
      toast(name + ' added to today\'s menu'); render();
    },
    impapply() { return applyImport(); },
    impcancel() { S.imp = null; render(); },

    reject(d) { S.rejecting = Number(d.id); render(); },
    rejectno() { S.rejecting = null; render(); },
    rejectwhy(d) { S.rejecting = null; return setOrder(d.id, { status: 'rejected', reject_reason: REASONS[d.v] }); },
    next(d) { const o = byId(S.orders, d.id); return setOrder(d.id, { status: NEXT[o.status][0] }); },
    paid(d) { const o = byId(S.orders, d.id); return setOrder(d.id, { paid: !o.paid }); },
    async viewshot(d) {
      if (S.shotUrls[d.id]) { delete S.shotUrls[d.id]; return render(); }
      const o = byId(S.orders, d.id); if (!o.screenshot_path) return toast('No screenshot');
      const { data, error } = await sb.storage.from('screenshots').createSignedUrl(o.screenshot_path, 600);
      if (error) return fail(error); S.shotUrls[d.id] = data.signedUrl; render();
    },
    async deliverall(d) {
      const ids = S.orders.filter((o) => o.status === 'ready' && o.spot === d.v).map((o) => o.id);
      const { error } = await sb.from('orders').update({ status: 'delivered', updated_at: new Date().toISOString() }).in('id', ids);
      if (error) return fail(error); await loadOrders(); render();
    },
    picklast() { S.pick = new Set(lastDayIds()); if (!S.pick.size) toast('No earlier menu found. Tick items yourself.'); render(); },
    pickall() { S.pick = new Set(S.menu.filter((m) => m.active).map((m) => m.id)); render(); },
    picknone() { S.pick = new Set(); render(); },
    async savemenu() {
      const ids = Array.from(S.pick || []);
      if (!ids.length && !confirmSafe('Close the menu for today?')) return;
      const { error } = await sb.rpc('set_today_menu', { p_ids: ids });
      if (error) return fail(error);
      await loadCommon(); S.pick = null;
      toast(ids.length ? 'Today\'s menu is open: ' + ids.length + ' items' : 'Menu closed for today');
      if (ids.length) { S.tab = 'vmenu'; S.justOpened = true; render(); window.scrollTo(0, 0); setTimeout(() => { S.justOpened = false; }, 100); }
      else { S.tab = 'queue'; render(); }
    },
    async phoneorder() { S.po = poBlank(); S.tab = 'phone'; render(); window.scrollTo(0, 0); await loadPhoneCustomers(); if (S.tab === 'phone') { render(); const f = document.getElementById('poq'); if (f) f.focus(); } },
    pocancel() { S.po = null; S.tab = 'queue'; render(); },
    popick(d) {
      const P = S.po;
      if (d.k === 'n') { const n = capName(P.q); if (n.length < 2) return toast('Enter at least 2 letters of the name'); P.who = { k: 'n', name: n }; }
      else if (d.k === 'u') { const p = S.people.find((x) => x.id === d.id); if (p) P.who = { k: 'u', id: p.id, name: p.name }; }
      else { const c = (S.phoneCustomers || []).find((x) => x.id === Number(d.id)); if (c) P.who = { k: 'c', id: c.id, name: c.name }; }
      render();
    },
    poclear() { S.po.who = null; render(); const f = document.getElementById('poq'); if (f) { f.focus(); f.select(); } },
    poadd(d) { const c = S.po.cart; c[d.id] = Math.min(50, (c[d.id] || 0) + 1); render(); },
    posub(d) { const c = S.po.cart; c[d.id] = (c[d.id] || 0) - 1; if (c[d.id] <= 0) delete c[d.id]; render(); },
    popay(d) { S.po.pay = d.v; render(); },
    async poplace() {
      const P = S.po, n = document.getElementById('ponote'); if (n) P.note = n.value;
      if (!P.who) { toast('Choose who the order is for'); const f = document.getElementById('poq'); if (f) f.focus(); return; }
      const items = Object.keys(P.cart).filter((k) => P.cart[k] > 0).map((k) => ({ id: Number(k), qty: P.cart[k] }));
      if (!items.length) return toast('Add at least one item');
      if (!P.spot) return toast('Choose where to deliver');
      const { data, error } = await sb.rpc('vendor_place_order', { p_user: P.who.k === 'u' ? P.who.id : null, p_customer: P.who.k === 'c' ? P.who.id : null, p_new_name: P.who.k === 'n' ? P.who.name : null, p_items: items, p_spot: P.spot, p_pay: P.pay, p_note: P.note || '' });
      if (error) return fail(error);
      toast('Phone order #' + (data && data.token ? data.token : '') + ' added for ' + P.who.name);
      S.po = null; S.tab = 'queue'; S.qview = 'open'; await loadOrders(); render(); window.scrollTo(0, 0);
    },
    dueack(d) { ack[d.v] = d.v[0] === 's' ? 1 : nowMs() + SNOOZE * 60000; saveAck(); render(); },
    dueshow(d) {
      S.tab = 'queue'; S.qview = 'open'; render();
      const el = document.getElementById('ord-' + d.id);
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600); }
    },
    copymenu() {
      const t = document.getElementById('sharemsg'), msg = t ? t.value : menuMessage();
      const done = () => toast('Message copied. Paste it in WhatsApp');
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(msg).then(done, () => { t.select(); document.execCommand('copy'); done(); });
      else { t.select(); document.execCommand('copy'); done(); }
    },
    async avail(d) { const { error } = await sb.rpc('set_item_today', { p_id: Number(d.id), p_available: d.v === '1' }); if (error) return fail(error); await loadCommon(); render(); },
    async additem() {
      const name = document.getElementById('ni').value.trim(), price = parseInt(document.getElementById('np').value, 10), category = document.getElementById('nc').value.trim() || 'Other';
      if (!name || isNaN(price)) return toast('Enter item name and price');
      const { error } = await sb.from('menu_items').insert({ name, price, category, sort: S.menu.length });
      if (error) return fail(error.code === '23505' ? new Error('That item already exists') : error);
      toast('Added ' + name); await loadCommon(); render();
    },
    async saveitem(d) {
      const patch = {}; document.querySelectorAll('[data-item="' + d.id + '"]').forEach((el) => { patch[el.dataset.k] = el.dataset.k === 'price' ? parseInt(el.value, 10) : el.value.trim(); });
      if (!patch.name || isNaN(patch.price)) return toast('Name and price are needed');
      const { error } = await sb.from('menu_items').update(patch).eq('id', d.id);
      if (error) return fail(error); toast('Saved'); await loadCommon(); render();
    },
    async toggleitem(d) { const m = byId(S.menu, d.id); const { error } = await sb.from('menu_items').update({ active: !m.active }).eq('id', d.id); if (error) return fail(error); await loadCommon(); render(); },
    async delitem(d) { if (!confirmSafe('Delete this item for good?')) return; const { error } = await sb.from('menu_items').delete().eq('id', d.id); if (error) return fail(error); await loadCommon(); render(); },
    async addspot() {
      const name = document.getElementById('ns').value.trim(); if (!name) return;
      const { error } = await sb.from('spots').insert({ name, sort: S.spots.length });
      if (error) return fail(error.code === '23505' ? new Error('That spot already exists') : error); await loadCommon(); render();
    },
    async delspot(d) { const { error } = await sb.from('spots').delete().eq('id', d.id); if (error) return fail(error); await loadCommon(); render(); },
    async exportxl() {
      if (!window.XLSX) return toast('Excel tool still loading, try again');
      const m = document.getElementById('xm').value; if (!m) return toast('Pick a month');
      const [y, mo] = m.split('-').map(Number);
      const end = new Date(Date.UTC(y, mo, 0)).toISOString().slice(0, 10);
      const { data, error } = await sb.from('orders').select('*').gte('order_date', m + '-01').lte('order_date', end).order('order_date').order('token');
      if (error) return fail(error);
      if (!data.length) return toast('No orders in that month');
      const rows = data.map((o) => ({
        Date: o.order_date, Token: o.token, Time: timeOf(o.created_at), Name: o.customer_name, From: o.source === 'phone' ? 'Phone' : 'App', Items: itemsText(o.items), Total: o.total,
        Payment: payLabel(o), Paid: o.pay === 'monthly' ? 'Monthly bill' : (o.paid ? 'Yes' : 'No'), Lunch: o.is_lunch ? 'Yes' : '', Spot: o.spot,
        'Deliver at': o.deliver_at || 'Now', Status: STATUS[o.status], 'Reject reason': o.reject_reason || '', Note: o.note || ''
      }));
      const ok = data.filter((o) => o.status === 'delivered');
      const sum = (l) => l.reduce((a, o) => a + o.total, 0);
      const summary = [{ Item: 'Delivered orders', Value: ok.length }, { Item: 'Total sales', Value: sum(ok) },
        { Item: 'Cash', Value: sum(ok.filter((o) => o.pay === 'cash')) }, { Item: 'UPI', Value: sum(ok.filter((o) => o.pay === 'upi')) }];
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(rows), 'Orders');
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(summary), 'Summary');
      window.XLSX.writeFile(wb, 'Foodsters-orders-' + m + '.xlsx');
    },
    async savesettings() {
      const { error } = await sb.from('settings').update({ upi_id: document.getElementById('upi').value.trim() }).eq('id', 1);
      if (error) return fail(error); toast('Saved'); await loadCommon(); render();
    }
  };
  // Tap twice to confirm (avoids browser pop-up dialogs)
  let confirmKey = null, confirmT;
  function confirmSafe(msg) {
    if (confirmKey === msg) { confirmKey = null; return true; }
    confirmKey = msg; clearTimeout(confirmT); confirmT = setTimeout(() => { confirmKey = null; }, 3000);
    toast(msg + ' Tap again to confirm.'); return false;
  }

  // Excel upload REPLACES the menu (and spots, if the file has a Spots sheet). Shows a preview first.
  async function importExcel(file) {
    if (!window.XLSX) return toast('Excel reader still loading, try again');
    try {
      const wb = window.XLSX.read(await file.arrayBuffer());
      const find = (n) => wb.SheetNames.find((x) => x.trim().toLowerCase() === n);
      const norm = (row) => { const o = {}; Object.keys(row).forEach((k) => { o[k.trim().toLowerCase()] = row[k]; }); return o; };
      const rows = window.XLSX.utils.sheet_to_json(wb.Sheets[find('menu') || wb.SheetNames[0]]).map(norm);
      const items = [], seen = new Set(); let skipped = 0;
      rows.forEach((r) => {
        const name = String(r.item || r.name || '').trim(), price = parseInt(String(r.price == null ? '' : r.price).replace(/[^\d]/g, ''), 10);
        const category = String(r.category || 'Other').trim() || 'Other';
        if (!name || isNaN(price) || seen.has(name.toLowerCase())) { skipped++; return; }
        seen.add(name.toLowerCase()); items.push({ name, price, category });
      });
      if (!items.length) return toast('No items found. The sheet needs Item and Price columns.');
      const sp = find('spots');
      let spots = null;
      if (sp) {
        const ss = new Set();
        spots = window.XLSX.utils.sheet_to_json(wb.Sheets[sp]).map(norm).map((r) => String(r.spot || r.name || '').trim())
          .filter((n) => n && !ss.has(n.toLowerCase()) && ss.add(n.toLowerCase()));
      }
      const keepNames = new Set(items.map((i) => i.name.toLowerCase()));
      const removeItems = S.menu.filter((m) => !keepNames.has(m.name.trim().toLowerCase()));
      const removeSpots = spots ? S.spots.filter((x) => !spots.some((n) => n.toLowerCase() === x.name.toLowerCase())) : [];
      S.imp = { file: file.name, items, spots, removeItems, removeSpots, skipped };
      render(); window.scrollTo(0, 0);
    } catch (e) { fail(e); }
  }
  async function applyImport() {
    const imp = S.imp; if (!imp) return;
    S.busy = true; render();
    try {
      const existing = {}; S.menu.forEach((m) => { existing[m.name.trim().toLowerCase()] = m; });
      const inserts = [];
      for (let i = 0; i < imp.items.length; i++) {
        const it = imp.items[i], ex = existing[it.name.toLowerCase()];
        if (ex) { const { error } = await sb.from('menu_items').update({ name: it.name, price: it.price, category: it.category, active: true, sort: i }).eq('id', ex.id); if (error) throw error; }
        else inserts.push({ name: it.name, price: it.price, category: it.category, sort: i });
      }
      if (inserts.length) { const { error } = await sb.from('menu_items').insert(inserts); if (error) throw error; }
      if (imp.removeItems.length) { const { error } = await sb.from('menu_items').delete().in('id', imp.removeItems.map((m) => m.id)); if (error) throw error; }
      if (imp.spots) {
        const have = {}; S.spots.forEach((x) => { have[x.name.toLowerCase()] = x; });
        for (let i = 0; i < imp.spots.length; i++) {
          const n = imp.spots[i], ex = have[n.toLowerCase()];
          if (ex) { const { error } = await sb.from('spots').update({ name: n, sort: i }).eq('id', ex.id); if (error) throw error; }
          else { const { error } = await sb.from('spots').insert({ name: n, sort: i }); if (error) throw error; }
        }
        if (imp.removeSpots.length) { const { error } = await sb.from('spots').delete().in('id', imp.removeSpots.map((x) => x.id)); if (error) throw error; }
      }
      toast('Menu replaced: ' + imp.items.length + ' items' + (imp.spots ? ', ' + imp.spots.length + ' spots' : ''));
      S.imp = null;
      await loadCommon();
    } catch (e) { fail(e); }
    S.busy = false; render();
  }
  function importPreview() {
    const imp = S.imp; if (!imp) return '';
    const newCount = imp.items.filter((i) => !S.menu.some((m) => m.name.trim().toLowerCase() === i.name.toLowerCase())).length;
    return '<div class="card new-order"><div class="bold" style="font-size:17px">Replace the menu with ' + esc(imp.file) + '?</div>' +
      '<div class="small"><b>Items:</b> ' + imp.items.length + ' in the file (' + newCount + ' new, ' + (imp.items.length - newCount) + ' updated)' + (imp.removeItems.length ? '. <b style="color:var(--bad)">' + imp.removeItems.length + ' old item' + (imp.removeItems.length > 1 ? 's' : '') + ' will be removed:</b> ' + esc(imp.removeItems.map((m) => m.name).join(', ')) : '. Nothing will be removed.') + '</div>' +
      '<div class="small"><b>Spots:</b> ' + (imp.spots ? imp.spots.length + ' in the file' + (imp.removeSpots.length ? '. <b style="color:var(--bad)">Removed:</b> ' + esc(imp.removeSpots.map((x) => x.name).join(', ')) : '. Nothing will be removed.') : 'no Spots sheet in the file, so spots stay as they are.') + '</div>' +
      (imp.skipped ? '<div class="small muted">' + imp.skipped + ' row' + (imp.skipped > 1 ? 's' : '') + ' skipped (blank, no price, or repeated).</div>' : '') +
      '<div class="small muted">New items start switched off; the vendor turns them on in Today\'s menu. Past orders and bills are not affected.</div>' +
      '<div class="pills"><button class="btn ghost" data-act="impcancel">Cancel</button><button class="btn primary" data-act="impapply"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Replacing…' : 'Replace menu') + '</button></div></div>';
  }

  // ---------- events ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    const fn = A[el.dataset.act]; if (fn) Promise.resolve(fn(el.dataset)).catch(fail);
  });
  function autoAlerts() {
    if (S.sound || !S.alertsWanted || !S.profile || S.mode === 'staff') return;
    startAlerts();
    // redraw after the tap finishes, so the first tap still reaches its button
    let t; const go = () => { clearTimeout(t); document.removeEventListener('click', go); setTimeout(render, 0); };
    document.addEventListener('click', go); t = setTimeout(go, 1500);
  }
  document.addEventListener('pointerdown', autoAlerts, true);
  document.addEventListener('keydown', autoAlerts, true);
  document.addEventListener('input', (e) => {
    if (e.target.id === 'poq' && S.po) { S.po.q = e.target.value; const s = document.getElementById('posug'); if (s) s.innerHTML = poSuggest(); return; }
    if (e.target.id === 'ponote' && S.po) { S.po.note = e.target.value; return; }
    const k = e.target.dataset && e.target.dataset.input; if (k) S[k] = e.target.value;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && S.anim) { S.anim = null; render(); return; }
    if (e.key !== 'Enter' || !e.target.id) return;
    const m = { em: 'login', otp: 'verify', fn: 'savename', ln: 'savename', ns: 'addspot' }[e.target.id]; if (m) A[m]();
  });
  document.addEventListener('change', async (e) => {
    const k = e.target.dataset && e.target.dataset.change; if (!k) return;
    const v = e.target.value;
    if (k === 'pick') { const id = Number(e.target.dataset.id); if (!S.pick) S.pick = new Set(); if (e.target.checked) S.pick.add(id); else S.pick.delete(id); render(); }
    else if (k === 'pospot' && S.po) { S.po.spot = v; }
    else if (k === 'spot') { S.spot = v; localStorage.setItem('fs_spot', v); }
    else if (k === 'lspot') { S.lunchSpot = v; }
    else if (k === 'accdate') { S.accDate = v && v <= today() ? v : today(); S.shotUrls = {}; try { await loadExtra(); } catch (er) { fail(er); } render(); }
    else if (k === 'dish') { S.lunchDish = Number(v); }
    else if (k === 'billmonth') { S.billMonth = v || null; S.shotUrls = {}; try { await loadExtra(); } catch (er) { fail(er); } render(); }
    else if (k === 'latershot' || k === 'billshot') {
      const f = e.target.files[0], id = e.target.dataset.id; e.target.value = ''; if (!f) return;
      try {
        toast('Uploading…');
        const path = await uploadShot(f);
        const r = k === 'latershot' ? await sb.rpc('attach_payment', { p_order: Number(id), p_path: path }) : await sb.rpc('pay_monthly_bill', { p_month: id, p_path: path });
        if (r.error) throw r.error;
        await loadOrders(); await loadExtra(); toast('Payment screenshot sent. Thank you!'); render();
      } catch (er) { fail(er); }
    }

    else if (k === 'later') S.later = v;
    else if (k === 'shot') { const f = e.target.files[0]; if (f) { S.shotFile = f; S.shotName = f.name; render(); } }
    else if (k === 'excel') { const f = e.target.files[0]; if (f) importExcel(f); e.target.value = ''; }
    else if (k === 'mode') { S.mode = v; S.tab = null; S.shotUrls = {}; window.scrollTo(0, 0); await refresh(); }
    else if (k === 'role') { const { error } = await sb.from('profiles').update({ role: v }).eq('id', e.target.dataset.id); if (error) fail(error); else toast('Role updated'); await loadPeople(); render(); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.profile) { refresh(); if (S.sound) keepAwake(); } });

  // ---------- start ----------
  async function onSession(session) {
    S.session = session;
    if (!session) { S.profile = null; if (channel) sb.removeChannel(channel); render(); return; }
    let { data } = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
    if (!data) { await new Promise((r) => setTimeout(r, 800)); ({ data } = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle()); }
    S.profile = data || { id: session.user.id, email: session.user.email, role: 'staff', name: '' };
    S.mode = S.profile.role; S.tab = null;
    subscribe(); await refresh();
    if (S.mode === 'vendor' && S.menu.length && !menuOpenToday()) { S.tab = 'vmenu'; render(); }
  }
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'INITIAL_SESSION') {
      if ((S.session && session && S.session.user.id === session.user.id) && ev === 'SIGNED_IN') { S.session = session; return; }
      setTimeout(() => onSession(session).catch(fail), 0);
    } else if (session) S.session = session;
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
