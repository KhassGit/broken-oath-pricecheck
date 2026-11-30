import { ref } from 'vue';
import { freshItem } from './craftSession.mjs';
export const workpiece = ref(freshItem('silk_helm_4'));
const history = [];
export function commitStep(item) {
  history.push(workpiece.value);
  workpiece.value = item;
}
export function undoStep() {
  if (history.length) workpiece.value = history.pop();
}
export function resetItem(base) {
  history.length = 0;
  workpiece.value = freshItem(base);
}
