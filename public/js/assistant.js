document.addEventListener('DOMContentLoaded', () => {
  const assistant = document.getElementById('hanapAssistant');
  if (!assistant) return;

  const panel = document.getElementById('hanapAssistantPanel');
  const toggle = document.getElementById('hanapAssistantToggle');
  const close = document.getElementById('hanapAssistantClose');
  const messagesElement = document.getElementById('hanapAssistantMessages');
  const suggestions = document.getElementById('hanapAssistantSuggestions');
  const form = document.getElementById('hanapAssistantForm');
  const input = document.getElementById('hanapAssistantInput');
  const send = document.getElementById('hanapAssistantSend');
  const conversation = [];

  function setOpen(isOpen) {
    panel.hidden = !isOpen;
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Close HANAP AI Assistant' : 'Open HANAP AI Assistant');
    if (isOpen) {
      input.focus();
    } else {
      toggle.focus();
    }
  }

  function isSafeInternalUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return false;
    const trimmed = rawUrl.trim();
    return trimmed.startsWith('/') && !trimmed.startsWith('//') && !/^\/\\/.test(trimmed) && !/[\r\n\0]/.test(trimmed);
  }

  function buildAssistantLoginUrl(baseLoginUrl) {
    const rawNext = `${window.location.pathname || ''}${window.location.search || ''}`;
    const nextPathOnly = rawNext.split('?')[0].toLowerCase();
    const safeNext = (isSafeInternalUrl(rawNext) && !['/login', '/register', '/logout'].includes(nextPathOnly) && !nextPathOnly.startsWith('/auth/'))
      ? rawNext
      : '/dashboard';
    const base = isSafeInternalUrl(baseLoginUrl) ? baseLoginUrl.trim() : '/login?auth_required=1';
    const separator = base.includes('?') ? '&' : '?';
    return base.includes('next=') ? base : `${base}${separator}next=${encodeURIComponent(safeNext)}`;
  }

  function addMessage(text, type) {
    const message = document.createElement('div');
    message.className = `hanap-assistant__message hanap-assistant__message--${type}`;
    message.textContent = text;
    messagesElement.append(message);
    messagesElement.scrollTop = messagesElement.scrollHeight;
    return message;
  }

  function addAuthPromptMessage(text, loginUrl) {
    const message = document.createElement('div');
    message.className = 'hanap-assistant__message hanap-assistant__message--error hanap-assistant__message--auth';

    const copy = document.createElement('p');
    copy.className = 'hanap-assistant__auth-text';
    copy.textContent = text;

    const link = document.createElement('a');
    link.className = 'hanap-assistant__signin-btn';
    link.href = buildAssistantLoginUrl(loginUrl);

    const svgNs = 'http://www.w3.org/2000/svg';
    const icon = document.createElementNS(svgNs, 'svg');
    icon.setAttribute('width', '14');
    icon.setAttribute('height', '14');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '2.2');
    icon.setAttribute('stroke-linecap', 'round');
    icon.setAttribute('stroke-linejoin', 'round');
    icon.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(svgNs, 'path');
    path.setAttribute('d', 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4');
    const polyline = document.createElementNS(svgNs, 'polyline');
    polyline.setAttribute('points', '10 17 15 12 10 7');
    const line = document.createElementNS(svgNs, 'line');
    line.setAttribute('x1', '15');
    line.setAttribute('y1', '12');
    line.setAttribute('x2', '3');
    line.setAttribute('y2', '12');
    icon.append(path, polyline, line);

    const label = document.createElement('span');
    label.textContent = 'Sign In';
    link.append(icon, label);

    message.append(copy, link);
    messagesElement.append(message);
    messagesElement.scrollTop = messagesElement.scrollHeight;
    return message;
  }

  async function sendMessage(text) {
    const userText = text.trim();
    if (!userText || send.disabled) return;

    if (suggestions) suggestions.remove();
    addMessage(userText, 'user');
    input.value = '';
    send.disabled = true;
    const pendingMessage = addMessage('Looking for an answer about HANAP...', 'assistant');

    try {
      const requestMessages = [
        ...conversation,
        { role: 'user', text: userText }
      ].slice(-12);
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRF-Token': assistant.dataset.csrfToken
        },
        body: JSON.stringify({ messages: requestMessages })
      });
      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (response.redirected && response.url.includes('/login')) {
        pendingMessage.remove();
        addAuthPromptMessage('Please sign in to use the HANAP assistant.', '/login?auth_required=1');
        return;
      }

      const result = contentType.includes('application/json') ? await response.json() : {};
      pendingMessage.remove();

      if (response.status === 401 || result.code === 'AUTH_REQUIRED') {
        addAuthPromptMessage(result.error || 'Please sign in to use the HANAP assistant.', result.loginUrl);
        return;
      }

      if (!response.ok) {
        addMessage(result.error || 'The assistant could not respond. Please try again.', 'error');
        return;
      }

      conversation.push(
        { role: 'user', text: userText },
        { role: 'model', text: result.reply }
      );
      addMessage(result.reply, 'assistant');
    } catch (error) {
      pendingMessage.remove();
      addMessage('Unable to reach the assistant. Check your connection and try again.', 'error');
    } finally {
      send.disabled = false;
      input.focus();
    }
  }

  toggle.addEventListener('click', () => setOpen(panel.hidden));
  close.addEventListener('click', () => setOpen(false));

  form.addEventListener('submit', event => {
    event.preventDefault();
    sendMessage(input.value);
  });

  messagesElement.addEventListener('click', event => {
    const promptButton = event.target.closest('[data-assistant-prompt]');
    if (promptButton) sendMessage(promptButton.dataset.assistantPrompt);
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) setOpen(false);
  });
});
