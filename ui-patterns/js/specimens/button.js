/* Reusable specimen registration extracted from the original base engine. */
export function registerButton(add){
  add('Button','Click the button to trigger a simple, familiar action.','Use for clear, frequent actions. Keep the label verb-led, make the hit target comfortable, and provide visible hover, pressed, and keyboard-focus states.','<div class="everyday-button-demo"><button type="button" class="everyday-button">Save changes</button><small class="everyday-button-status" role="status" aria-live="polite">Ready</small></div>',s=>{const b=$(s,'.everyday-button'),status=$(s,'.everyday-button-status');b.addEventListener('click',()=>{b.textContent='Saved';status.textContent='Changes saved (demo)';setTimeout(()=>{b.textContent='Save changes';status.textContent='Ready'},1400)})})
}
