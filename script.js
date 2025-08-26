(() => {
  const KEY_STORAGE = 'musicbank_gemini_api_key';

  const $apiKeyInput = document.getElementById('apiKeyInput');
  const $saveKeyBtn = document.getElementById('saveKeyBtn');
  const $promptInput = document.getElementById('promptInput');
  const $generateBtn = document.getElementById('generateBtn');
  const $statusText = document.getElementById('statusText');
  const $styleOutput = document.getElementById('styleOutput');
  const $lyricsOutput = document.getElementById('lyricsOutput');
  const $copyStyleBtn = document.getElementById('copyStyleBtn');
  const $copyLyricsBtn = document.getElementById('copyLyricsBtn');
  const $copyAllBtn = document.getElementById('copyAllBtn');

  function setStatus(message) {
    $statusText.textContent = message || '';
  }

  function setLoading(loading) {
    if (loading) {
      $generateBtn.disabled = true;
      $generateBtn.textContent = '생성 중…';
    } else {
      $generateBtn.disabled = false;
      $generateBtn.textContent = '가사 생성';
    }
  }

  function saveApiKey() {
    const key = ($apiKeyInput.value || '').trim();
    if (!key) {
      setStatus('API 키를 입력하세요.');
      return;
    }
    try {
      localStorage.setItem(KEY_STORAGE, key);
      setStatus('API 키가 저장되었습니다.');
    } catch (e) {
      console.error(e);
      setStatus('API 키 저장 중 오류가 발생했습니다.');
    }
  }

  function loadApiKey() {
    try {
      const saved = localStorage.getItem(KEY_STORAGE) || '';
      if (saved) $apiKeyInput.value = saved;
    } catch (e) {
      // ignore
    }
  }

  async function callGemini(apiKey, prompt) {
    // Vertex 아닌 공개 Generative Language API 엔드포인트 사용
    // 참고: https://ai.google.dev/gemini-api/docs
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=' + encodeURIComponent(apiKey);

    const systemInstruction = `너는 작사가야. 사용자가 제공한 주제/내용을 바탕으로 SUNO AI 형식에 맞춘 출력 두 가지를 만들어라.
1) 노래 스타일(장르/무드/템포/악기/레퍼런스 등) 5~8줄 내외로 간결하게. 포맷:
[STYLE]\n- 장르: ...\n- 무드: ...\n- 템포: ...\n- 악기: ...\n- 레퍼런스: ...\n- 보컬/분위기: ...\n
2) 가사: SUNO 입력에 바로 쓸 수 있게 섹션을 명확히. 포맷 예:
[LYRICS]\n[Intro]\n...\n[Verse 1]\n...\n[Pre-Chorus]\n...\n[Chorus]\n...\n[Verse 2]\n...\n[Bridge]\n...\n[Chorus]\n...\n[Outro]\n...\n
규칙: 한국어로 작성. 과도한 이모지 금지. 라임과 운율을 자연스럽게. 지나치게 길지 않게(전체 220~350자 정도).`;

    const contents = [
      { role: 'user', parts: [{ text: systemInstruction + '\n\n사용자 입력:\n' + prompt }] }
    ];

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents })
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error('API 오류: ' + res.status + ' ' + text);
    }

    const data = await res.json();
    // 예상 구조: data.candidates[0].content.parts[0].text
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return text;
  }

  function splitToStyleAndLyrics(fullText) {
    // 기대 포맷: [STYLE] ... [LYRICS] ...
    const styleMatch = /\[STYLE\][\s\S]*?(?=\[LYRICS\]|$)/i.exec(fullText);
    const lyricsMatch = /\[LYRICS\][\s\S]*/i.exec(fullText);
    const style = styleMatch ? styleMatch[0].trim() : '';
    const lyrics = lyricsMatch ? lyricsMatch[0].trim() : fullText.trim();
    return { style, lyrics };
  }

  async function onGenerate() {
    setStatus('');
    const apiKey = ($apiKeyInput.value || '').trim();
    const prompt = ($promptInput.value || '').trim();

    if (!apiKey) { setStatus('API 키를 먼저 입력/저장하세요.'); return; }
    if (!prompt) { setStatus('가사 주제/내용을 입력하세요.'); return; }

    setLoading(true);
    try {
      const fullText = await callGemini(apiKey, prompt);
      const { style, lyrics } = splitToStyleAndLyrics(fullText);
      $styleOutput.textContent = style || '[STYLE]\n- 장르: \n- 무드: \n- 템포: \n- 악기: \n- 레퍼런스: \n- 보컬/분위기: ';
      $lyricsOutput.textContent = lyrics || '[LYRICS]\n[Verse]\n내용을 입력하세요';
      setStatus('완료되었습니다. 복사 버튼으로 SUNO에 붙여넣기 하세요.');
    } catch (e) {
      console.error(e);
      setStatus('생성 중 오류가 발생했습니다: ' + (e?.message || e));
    } finally {
      setLoading(false);
    }
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('클립보드에 복사되었습니다.');
    } catch (e) {
      setStatus('복사에 실패했습니다. 텍스트를 직접 선택해 복사하세요.');
    }
  }

  function bindEvents() {
    $saveKeyBtn.addEventListener('click', saveApiKey);
    $generateBtn.addEventListener('click', onGenerate);
    $copyStyleBtn.addEventListener('click', () => copyText($styleOutput.textContent));
    $copyLyricsBtn.addEventListener('click', () => copyText($lyricsOutput.textContent));
    $copyAllBtn.addEventListener('click', () => copyText(($styleOutput.textContent + '\n\n' + $lyricsOutput.textContent).trim()));
  }

  // init
  loadApiKey();
  bindEvents();
})();



