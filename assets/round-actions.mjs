const icons = {
  play: '<path d="m8 5 12 7-12 7z" fill="currentColor" stroke="none"/>',
  flip: '<rect x="8" y="5" width="8" height="14" rx="2"/><path d="M5 9a7 7 0 0 0 0 7m14-1a7 7 0 0 0 0-7M2 14l3 2 2-3m10-2 2-3 3 2"/>',
  skip: '<path d="m3 5 9 7-9 7zm9 0 9 7-9 7z" fill="currentColor" stroke="none"/>',
};

export function roundActions(state, send) {
  const toolbar = document.createElement('div');
  toolbar.className = 'round-actions';
  function control(label, symbol, action, className = '') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.dataset.roomFocus = action;
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[symbol] + '</svg><span></span>';
    button.lastChild.textContent = label;
    button.onclick = () => send(action, { reviewId: state.reviewId });
    toolbar.append(button);
    return button;
  }

  if (state.phase === 'reveal') {
    if (!state.confirmFinal && state.stealDecision?.status !== 'pending') control('Next player', 'skip', 'next', 'primary');
    return toolbar;
  }
  if (!['turn', 'hold', 'steal'].includes(state.phase)) return toolbar;
  if (state.phase === 'hold') control('Continue', 'play', 'continue-round', 'primary');
  control('Reveal', 'flip', 'reveal', state.phase === 'hold' ? '' : 'primary');
  const skip = control('Skip to next player', 'skip', 'skip-player', 'round-skip');
  const dialog = document.createElement('dialog');
  dialog.className = 'round-confirm';
  dialog.setAttribute('aria-label', 'Skip to next player?');
  dialog.innerHTML = '<h2>Skip to next player?</h2><p>This discards the current song and ends all attempts for it.</p>' +
    '<form method="dialog"><button value="cancel" autofocus>Keep playing</button>' +
    '<button class="primary" value="skip">Skip turn</button></form>';
  skip.onclick = () => {
    dialog.returnValue = '';
    dialog.showModal();
  };
  dialog.onclose = () => {
    if (dialog.returnValue === 'skip' && dialog.isConnected) send('skip-player');
  };
  toolbar.append(dialog);
  return toolbar;
}
