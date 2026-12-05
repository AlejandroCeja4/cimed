const links=[...document.querySelectorAll('.button')];
document.addEventListener('keydown',event=>{const i=links.indexOf(document.activeElement);if(i<0)return;const delta={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];if(delta===undefined)return;event.preventDefault();links[(i+delta+links.length)%links.length].focus();});
