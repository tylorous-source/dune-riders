// Only for the public website. Online battles need the connection that the game's Claude page
// provides, so here Play online says that plainly instead of offering buttons that can't work.
const $ = id => document.getElementById(id);
$('friends').addEventListener('click', () => {
  if (window.claude?.use) return;
  const [text, small] = [$('online').querySelector('p'), $('online').querySelector('small')];
  text.textContent = 'Online battles don’t work on this website. They only work on the game’s Claude page, for players signed in to Claude.';
  small.textContent = 'You can still ride alone here, with all three lands, the bosses and the shop.';
  $('ocode').hidden = $('ofind').hidden = true;
});
