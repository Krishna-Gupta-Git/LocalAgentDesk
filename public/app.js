
    const $ = id => document.getElementById(id);
    let workspace = localStorage.getItem('lad.workspace') || '';
    let attachments = [];
    let busy = false;
    const fmtSize = n => n < 1024 ? `${n} B` : n < 1048576 ? `${(n/1024).toFixed(0)} KB` : `${(n/1048576).toFixed(1)} MB`;
    async function api(url, options={}) {
      const response = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers||{}) } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
      return data;
    }
    function setStatus(ok, text) { $('statusDot').className = `dot${ok ? ' ok' : ''}`; $('statusText').textContent = text; }
    async function refreshState() {
      try {
        const s = await api('/api/state', { headers: {} });
        setStatus(s.claudeAvailable, s.claudeAvailable ? `Claude Code ${s.claudeVersion}` : 'Claude Code not found on PATH');
        $('baseUrl').value = s.baseUrl;
        $('model').value = s.model;
        if (!workspace) { workspace=s.defaultWorkspace; localStorage.setItem('lad.workspace',workspace); $('workspacePath').textContent=workspace; $('workspacePath').classList.remove('empty'); }
        else { $('workspacePath').textContent=workspace; $('workspacePath').classList.remove('empty'); }
        $('providerSummary').textContent = `${s.keyConfigured ? 'Provider key loaded in memory' : 'No key loaded yet'}\n${s.baseUrl}`;
        if (!s.keyConfigured) openSettings();
      } catch (e) { setStatus(false, e.message); }
    }
    function openSettings() { $('settingsModal').style.display = 'flex'; }
    function closeSettings() { $('settingsModal').style.display = 'none'; }
    function addFileLinks(box, files=[]) {
      if (!files.length) return;
      const row = document.createElement('div'); row.className='files';
      for (const file of files) {
        const a=document.createElement('a'); a.className='result-link'; a.textContent=`↓ ${file}`; a.href=`/api/file?workspace=${encodeURIComponent(workspace)}&path=${encodeURIComponent(file)}`; a.download=file.split(/[\\/]/).pop(); row.append(a);
      }
      box.append(row);
    }
    function appendMessage(role, text, files=[]) {
      $('welcome').classList.add('hidden');
      const box = document.createElement('article'); box.className = `message ${role}`;
      const meta = document.createElement('div'); meta.className = 'meta'; meta.textContent = role === 'user' ? 'You' : role === 'error' ? 'Could not complete' : 'Claude Code'; box.append(meta);
      const content = document.createElement('div'); content.textContent = text; box.append(content);
      addFileLinks(box,files);
      $('messages').append(box); $('messages').scrollTop=$('messages').scrollHeight;
      return {box, content, meta};
    }
    function renderAttachments() {
      const row = $('attachmentList'); row.replaceChildren();
      attachments.forEach((a, i) => {
        const chip=document.createElement('span'); chip.className='attach-chip'; chip.textContent=`${a.name} · ${fmtSize(a.size)}`;
        const x=document.createElement('button'); x.type='button'; x.textContent='×'; x.setAttribute('aria-label',`Remove ${a.name}`); x.onclick=()=>{attachments.splice(i,1);renderAttachments();}; chip.append(x); row.append(chip);
      });
    }
    async function chooseWorkspace() {
      const btn=$('chooseFolder'); btn.disabled=true; btn.innerHTML='<span class="spinner"></span>Opening…';
      try { const r=await api('/api/pick-folder',{method:'POST',body:'{}'}); if(r.folder){workspace=r.folder;localStorage.setItem('lad.workspace',workspace);$('workspacePath').textContent=workspace;$('workspacePath').classList.remove('empty');} }
      catch(e){appendMessage('error',e.message);}
      finally { btn.disabled=false; btn.textContent='Choose folder'; }
    }
    async function setProvider() {
      const key=$('apiKey').value;
      if(!key){appendMessage('error','Paste your provider key in Settings. The app will not display or save it.');return;}
      try {
        $('saveSettings').disabled=true;
        await api('/api/config',{method:'POST',body:JSON.stringify({baseUrl:$('baseUrl').value,apiKey:key,model:$('model').value})});
        $('apiKey').value=''; closeSettings(); await refreshState();
      } catch(e){appendMessage('error',e.message);} finally {$('saveSettings').disabled=false;}
    }
    async function attachFiles(fileList) {
      if(!workspace){appendMessage('error','Choose a workspace folder before attaching files.');return;}
      for(const file of fileList){
        if(file.size>18*1024*1024){appendMessage('error',`${file.name} is larger than the 18 MB attachment limit.`);continue;}
        try {
          const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=()=>reject(new Error('Could not read file.'));r.readAsDataURL(file);});
          const saved=await api('/api/attach',{method:'POST',body:JSON.stringify({workspace,name:file.name,data})}); attachments.push(saved); renderAttachments();
        } catch(e){appendMessage('error',`${file.name}: ${e.message}`);}
      }
      $('fileInput').value='';
    }
    async function sendPrompt() {
      const prompt=$('prompt').value.trim();
      if(!prompt)return;
      if(!workspace){appendMessage('error','Choose a workspace folder first.');return;}
      if(busy)return;
      busy=true; $('sendBtn').disabled=true; $('sendBtn').textContent='Working…'; appendMessage('user',prompt,attachments.map(a=>a.name));
      const assistant=appendMessage('assistant','Starting Claude Code…');
      $('prompt').value='';
      try {
        const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({workspace,prompt,allowEdits:$('allowEdits').checked,attachments:attachments.map(a=>a.path)})});
        if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||`Request failed (${response.status}).`);}
        if(!response.headers.get('content-type')?.includes('text/event-stream')){const data=await response.json().catch(()=>({}));throw new Error(data.error||'The app returned an unexpected response. Restart the app and refresh this page.');}
        const reader=response.body.getReader();const decoder=new TextDecoder();let pending='';let receivedText=false;let completed=null;let streamError='';
        const consumeFrame=frame=>{
          let event='message';let dataText='';
          for(const line of frame.split(/\r?\n/)){if(line.startsWith('event:'))event=line.slice(6).trim();else if(line.startsWith('data:'))dataText+=line.slice(5).trim();}
          if(!dataText)return;let data;try{data=JSON.parse(dataText);}catch{return;}
          if(event==='status'&&!receivedText)assistant.content.textContent=data.text||'Working…';
          if(event==='delta'&&data.text){if(!receivedText){receivedText=true;assistant.content.textContent='';}assistant.content.textContent+=data.text;$('messages').scrollTop=$('messages').scrollHeight;}
          if(event==='complete')completed=data;
          if(event==='error')streamError=data.error||'Claude Code could not finish the request.';
        };
        while(true){const {value,done}=await reader.read();if(done)break;pending+=decoder.decode(value,{stream:true});let split;while((split=pending.indexOf('\n\n'))>=0){consumeFrame(pending.slice(0,split));pending=pending.slice(split+2);}}
        pending+=decoder.decode();if(pending.trim())consumeFrame(pending);
        if(streamError)throw new Error(streamError);
        if(!receivedText&&completed?.text){assistant.content.textContent=completed.text;receivedText=true;}
        if(!receivedText)assistant.content.textContent='(No text response was returned.)';
        addFileLinks(assistant.box,completed?.changedFiles||[]);attachments=[];renderAttachments();
      } catch(e){assistant.box.classList.add('error');assistant.meta.textContent='Could not complete';const current=assistant.content.textContent;assistant.content.textContent=current&&current!=='Starting Claude Code…'&&current!=='Claude Code started; waiting for the provider…'&&current!=='Connected to Claude Code; waiting for the provider…'?`${current}\n\nError: ${e.message}`:e.message;}
      finally {busy=false;$('sendBtn').disabled=false;$('sendBtn').textContent='Send prompt  ↑';$('prompt').focus();}
    }
    $('chooseFolder').onclick=chooseWorkspace;$('newChat').onclick=async()=>{if(workspace){try{await api('/api/new-session',{method:'POST',body:JSON.stringify({workspace})});}catch(e){appendMessage('error',e.message);return;}} $('messages').replaceChildren();$('messages').append($('welcome'));$('welcome').classList.remove('hidden');};
    $('openFolder').onclick=async()=>{if(!workspace)return appendMessage('error','Choose a workspace first.');try{await api('/api/open-folder',{method:'POST',body:JSON.stringify({workspace})});}catch(e){appendMessage('error',e.message);}};
    $('settingsBtn').onclick=openSettings;$('cancelSettings').onclick=closeSettings;$('saveSettings').onclick=setProvider;
    $('attachBtn').onclick=()=>$('fileInput').click();$('fileInput').onchange=e=>attachFiles([...e.target.files]);
    $('sendBtn').onclick=sendPrompt;$('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendPrompt();}};
    $('allowEdits').onchange=()=> $('editWarning').classList.toggle('hidden',!$('allowEdits').checked);
    refreshState();
  
