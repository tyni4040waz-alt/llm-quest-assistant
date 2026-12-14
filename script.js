window.addEventListener('load', () => {
    
    const canvas = document.getElementById('treeCanvas');
    const ctx = canvas.getContext('2d');
    let activeTaskNode = null;
    let camera = { zoom: 1 }; 
    let chatHistory = [];
    let currentTopic = "C++";
    let studentErrors = 0; 

    let nodes = [
        { id: 'topic_for', type: 'circle', x: 250, y: 150, startX: 250, startY: 150, r: 50, size: 60, label: 'Введение', color: '#4da6ff', vx: 0, vy: 0, isDragging: false, hoverAlpha: 0, scale: 1, targetScale: 1, completed: false },
        { id: 'task_1', type: 'square', x: 400, y: 300, startX: 400, startY: 300, r: 30, size: 60, label: 'Задание 1', color: '#ff4d4d', vx: 0, vy: 0, isDragging: false, hoverAlpha: 0, scale: 1, targetScale: 1, completed: false }
    ];

    let mouse = { x: 0, y: 0, isDown: false };
    let draggedNode = null;
    let dragStartX = 0, dragStartY = 0;
    let hasMoved = false;

    const toggleBtn = document.getElementById('toggle-panel-btn');
    const leftPanel = document.getElementById('left-panel');
    const notesContainer = document.getElementById('notes-container');
    const taskPanel = document.getElementById('task-panel');
    const chatBox = document.getElementById('chat-box');
    const inputField = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');

    toggleBtn.addEventListener('click', () => {
        leftPanel.classList.toggle('collapsed');
        toggleBtn.classList.toggle('collapsed');
        toggleBtn.innerText = leftPanel.classList.contains('collapsed') ? '▶' : '◀';
        setTimeout(resizeCanvas, 400); 
    });

    document.getElementById('reset-btn').addEventListener('click', () => {
        nodes.forEach(node => {
            node.x = node.startX; node.y = node.startY; node.vx = 0; node.vy = 0;
        });
    });

    function resizeCanvas() {
        const rect = canvas.parentElement.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            canvas.width = rect.width;
            canvas.height = rect.height;
        }
    }
    window.addEventListener('resize', resizeCanvas);

    function animate() {
        if (canvas.width === 0 || canvas.height === 0) { requestAnimationFrame(animate); return; }
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.save(); 
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.scale(camera.zoom, camera.zoom);
        ctx.translate(-canvas.width / 2, -canvas.height / 2);

        nodes.forEach(node => {
            if (!node.isDragging) {
                node.x += node.vx; node.y += node.vy;
                node.vx *= 0.92; node.vy *= 0.92;
                const rad = node.type === 'circle' ? node.r : node.size / 2;
                if (node.x < rad) { node.x = rad; node.vx *= -0.5; }
                if (node.x > canvas.width - rad) { node.x = canvas.width - rad; node.vx *= -0.5; }
                if (node.y < rad) { node.y = rad; node.vy *= -0.5; }
                if (node.y > canvas.height - rad) { node.y = canvas.height - rad; node.vy *= -0.5; }
            }
            let isHovered = false;
            if (!mouse.isDown && isPointInNode(mouse.x, mouse.y, node)) isHovered = true;
            node.hoverAlpha += (isHovered ? 0.1 : -0.1);
            node.hoverAlpha = Math.max(0, Math.min(1, node.hoverAlpha));
            node.scale += (node.targetScale - node.scale) * 0.2;
        });

        ctx.beginPath(); ctx.strokeStyle = '#555'; ctx.lineWidth = 3;
        if (nodes.length > 0) {
            ctx.moveTo(nodes[0].x, nodes[0].y);
            for(let i = 1; i < nodes.length; i++) { ctx.lineTo(nodes[i].x, nodes[i].y); }
        }
        ctx.stroke();

        nodes.forEach(node => {
            ctx.save();
            ctx.translate(node.x, node.y); ctx.scale(node.scale, node.scale); ctx.translate(-node.x, -node.y);

            if (node.completed) {
                ctx.shadowBlur = 15 + Math.sin(Date.now() / 300) * 10;
                ctx.shadowColor = '#FFD700'; ctx.fillStyle = '#332b00'; ctx.strokeStyle = '#FFD700'; ctx.lineWidth = 4;
            } else {
                ctx.shadowBlur = 10 + (node.hoverAlpha * 25); ctx.shadowColor = node.color;
                ctx.fillStyle = '#1a1a1a'; ctx.strokeStyle = node.color; ctx.lineWidth = 3 + (node.hoverAlpha * 2); 
            }

            if (node.type === 'circle') {
                ctx.beginPath(); ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else {
                ctx.fillRect(node.x - node.size/2, node.y - node.size/2, node.size, node.size);
                ctx.strokeRect(node.x - node.size/2, node.y - node.size/2, node.size, node.size);
            }

            ctx.shadowBlur = 0; ctx.fillStyle = node.completed ? '#FFD700' : '#fff';
            ctx.font = '14px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            node.label.split(' ').forEach((line, i) => { ctx.fillText(line, node.x, node.y + (i - (node.label.split(' ').length-1)/2) * 16); });
            ctx.restore();
        });

        ctx.restore(); 
        requestAnimationFrame(animate);
    }

    function getMousePos(e) {
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        return { x: (mouseX - canvas.width / 2) / camera.zoom + canvas.width / 2, y: (mouseY - canvas.height / 2) / camera.zoom + canvas.height / 2 };
    }

    function isPointInNode(x, y, node) {
        if (node.type === 'circle') return Math.sqrt((x - node.x)**2 + (y - node.y)**2) <= node.r;
        return x >= node.x - node.size/2 && x <= node.x + node.size/2 && y >= node.y - node.size/2 && y <= node.y + node.size/2;
    }

    canvas.addEventListener('wheel', (e) => {
        e.preventDefault(); 
        camera.zoom += e.deltaY * -0.001;
        camera.zoom = Math.max(0.3, Math.min(2, camera.zoom)); 
    }, { passive: false });

    canvas.addEventListener('mousedown', (e) => {
        mouse = { ...getMousePos(e), isDown: true }; hasMoved = false;
        nodes.forEach(node => {
            if (isPointInNode(mouse.x, mouse.y, node)) {
                draggedNode = node; node.isDragging = true; node.targetScale = 1.15;
                dragStartX = mouse.x - node.x; dragStartY = mouse.y - node.y; node.vx = 0; node.vy = 0;
            }
        });
    });

    canvas.addEventListener('mousemove', (e) => {
        const currentMouse = getMousePos(e);
        if (mouse.isDown && draggedNode) {
            hasMoved = true;
            const newX = currentMouse.x - dragStartX; const newY = currentMouse.y - dragStartY;
            draggedNode.vx = newX - draggedNode.x; draggedNode.vy = newY - draggedNode.y;
            draggedNode.x = newX; draggedNode.y = newY; canvas.style.cursor = 'grabbing';
        } else {
            mouse.x = currentMouse.x; mouse.y = currentMouse.y; mouse.isDown = false;
            let hovering = false;
            nodes.forEach(node => { if (isPointInNode(mouse.x, mouse.y, node)) hovering = true; });
            canvas.style.cursor = hovering ? 'grab' : 'default';
        }
    });

    canvas.addEventListener('mouseup', () => {
        mouse.isDown = false; canvas.style.cursor = 'default';
        if (draggedNode) {
            draggedNode.isDragging = false; draggedNode.targetScale = 1;
            
            if (!hasMoved) {
                if (draggedNode.type === 'square') {
                    notesContainer.style.display = 'none';
                    taskPanel.style.display = 'block';
                    activeTaskNode = draggedNode; 
                    studentErrors = 0; 
                    
                    inputField.value = `Учитель, мы изучаем тему "${currentTopic}". Я открыл задание "${draggedNode.label}". 
Сделай две вещи:
1. Сначала покажи мне ПРИМЕР решения типовой задачи (напиши код).
2. Затем придумай для меня НОВУЮ задачу на закрепление (напиши ТОЛЬКО условие, БЕЗ кода).`;
                    sendMessage();
                } else {
                    taskPanel.style.display = 'none';
                    generateNotes(draggedNode.label);
                }
            }
            draggedNode = null;
        }
    });

    document.getElementById('generate-tree-btn').addEventListener('click', async () => {
        const topic = prompt("Какую тему хотите изучить?");
        if (!topic) return;
        currentTopic = topic;
        studentErrors = 0; 
        
        chatBox.innerHTML += `<div class="msg bot"><b>Система:</b> Генерирую карту по теме "${topic}"...</div>`;

        const aiPrompt = `Ты — составитель учебных программ. Верни список тем в формате JSON.
НЕ ПИШИ КОД НА C++.
Пример: [{"type": "circle", "label": "Введение"}, {"type": "square", "label": "Задача 1"}]
Составь список для темы: "${topic}".`;

        try {
            const response = await fetch("http://localhost:5001/api/extra/generate/stream", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                    prompt: `<|im_start|>system\nТы — бездушный генератор JSON. Ты выводишь только JSON и ничего больше.<|im_end|>\n<|im_start|>user\n${aiPrompt}<|im_end|>\n<|im_start|>assistant\n`, 
                    max_length: 400, temperature: 0.1, stop_sequence: ["<|im_end|>", "```"] 
                })
            });
            const reader = response.body.getReader(); const decoder = new TextDecoder("utf-8");
            let fullReply = ""; 
            while (true) {
                const { done, value } = await reader.read();
                if (done) break; 
                const chunk = decoder.decode(value, { stream: true });
                chunk.split('\n').forEach(line => {
                    if (line.startsWith('data: ')) {
                        try { const data = JSON.parse(line.substring(6)); if (data.token) fullReply += data.token; } catch (e) {}
                    }
                });
            }
            const start = fullReply.indexOf('['); const end = fullReply.lastIndexOf(']');
            if (start !== -1 && end !== -1 && end > start) {
                let cleanJson = fullReply.substring(start, end + 1);
                try {
                    const newMapData = JSON.parse(cleanJson);
                    rebuildTree(newMapData, topic);
                    chatBox.innerHTML += `<div class="msg bot"><b>Система:</b> Карта создана!</div>`;
                } catch (e) { chatBox.innerHTML += `<div class="msg bot" style="color:red;">Ошибка JSON. Попробуй еще раз.</div>`; }
            } else { chatBox.innerHTML += `<div class="msg bot" style="color:red;">ИИ не выдал скобки [ ].</div>`; }
        } catch (error) { chatBox.innerHTML += `<div class="msg bot" style="color:red;">Ошибка сети: ${error.message}</div>`; }
    });

    function rebuildTree(mapData, topicName) {
        nodes = [];
        const width = canvas.width > 0 ? canvas.width : 800;
        const height = canvas.height > 0 ? canvas.height : 600;
        const centerX = width / 2;
        const startY = 80; const endY = height - 80;
        const stepY = mapData.length > 1 ? (endY - startY) / (mapData.length - 1) : 0;

        mapData.forEach((item, index) => {
            const dynamicOffset = Math.min(80, width / 4); 
            const xPos = centerX + ((index % 2 === 0) ? -dynamicOffset : dynamicOffset);
            const yPos = startY + (index * stepY); 
            const isSquare = item.type === 'square' || index % 2 !== 0; 
            
            nodes.push({
                id: 'gen_' + index, type: isSquare ? 'square' : 'circle',
                x: xPos, y: yPos, startX: xPos, startY: yPos,
                r: 50, size: 60, label: item.label || 'Тема',
                color: isSquare ? '#ff4d4d' : '#4da6ff',
                vx: 0, vy: 0, isDragging: false, hoverAlpha: 0, scale: 1, targetScale: 1, completed: false
            });
        });
    }

    async function generateNotes(topicName) {
        notesContainer.style.display = 'block';
        notesContainer.innerHTML = '<div style="color: #4da6ff;">Генерирую конспект...</div>';

        const aiPrompt = `Ты — учитель C++. Напиши краткий конспект по теме "${topicName}". Верни ТОЛЬКО JSON-массив без markdown, где каждый объект имеет "title" и "text". Пример: [{"title": "Определение", "text": "Вектор — это..."}]`;

        try {
            const response = await fetch("http://localhost:5001/api/extra/generate/stream", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                    prompt: `<|im_start|>system\nТы — бездушный генератор JSON.<|im_end|>\n<|im_start|>user\n${aiPrompt}<|im_end|>\n<|im_start|>assistant\n`, 
                    max_length: 600, temperature: 0.4, stop_sequence: ["<|im_end|>", "```"] 
                })
            });
            const reader = response.body.getReader(); const decoder = new TextDecoder("utf-8");
            let fullReply = ""; 
            while (true) {
                const { done, value } = await reader.read();
                if (done) break; 
                const chunk = decoder.decode(value, { stream: true });
                chunk.split('\n').forEach(line => {
                    if (line.startsWith('data: ')) {
                        try { const data = JSON.parse(line.substring(6)); if (data.token) fullReply += data.token; } catch (e) {}
                    }
                });
            }
            const start = fullReply.indexOf('['); const end = fullReply.lastIndexOf(']');
            if (start !== -1 && end !== -1) {
                let cleanJson = fullReply.substring(start, end + 1);
                try {
                    const notesData = JSON.parse(cleanJson);
                    notesContainer.innerHTML = ''; 
                    notesData.forEach(note => {
                        const card = document.createElement('div');
                        card.className = 'notes-card';
                        card.innerHTML = `<div class="notes-title">${note.title}</div><div class="notes-text">${marked.parse(note.text)}</div>`;
                        notesContainer.appendChild(card);
                    });
                } catch (e) { notesContainer.innerHTML = `<div style="color: red;">Ошибка JSON. Нажми на круг еще раз.</div>`; }
            } else { notesContainer.innerHTML = `<div style="color: red;">ИИ не выдал скобки [ ]. Попробуй еще раз.</div>`; }
        } catch (error) { notesContainer.innerHTML = `<div style="color: red;">Ошибка сети: ${error.message}</div>`; }
    }

    inputField.addEventListener('keydown', (e) => { if (e.key === "Enter") sendMessage(); });
    sendBtn.addEventListener('click', sendMessage);

    async function sendMessage() {
        const text = inputField.value;
        if (!text) return;

        chatBox.innerHTML += `<div class="msg user"><b>Ты:</b> ${text}</div>`;
        inputField.value = ''; chatBox.scrollTop = chatBox.scrollHeight;

        const botMsgId = "bot-msg-" + Date.now(); 
        chatBox.innerHTML += `<div class="msg bot" id="${botMsgId}"><b>ИИ:</b> <span id="text-${botMsgId}"></span></div>`;
        chatBox.scrollTop = chatBox.scrollHeight;

        // УМНЫЙ СИСТЕМНЫЙ ПРОМПТ
        const systemPrompt = `Ты — ИИ-учитель C++. 
ПРАВИЛО 1: Если ты проверяешь код и он НЕПРАВИЛЬНЫЙ — не пиши готовое решение целиком. Укажи на ошибку словами и дай подсказку.
ПРАВИЛО 2: Если студент ошибся 3 и более раз — стань максимально добрым. Разжуй ошибку по шагам, как для ребенка. Можешь показать 1-2 строчки кода для примера (например, как пишется условие или цикл), но НЕ РЕШАЙ задачу полностью.
ПРАВИЛО 3: Если код ПРАВИЛЬНЫЙ — похвали студента.`;
        
        let fullPrompt = `<|im_start|>system\n${systemPrompt}<|im_end|>\n`;
        chatHistory.forEach(h => fullPrompt += `<|im_start|>${h.role}\n${h.content}<|im_end|>\n`);
        fullPrompt += `<|im_start|>user\n${text}<|im_end|>\n<|im_start|>assistant\n`;

        try {
            const response = await fetch("http://localhost:5001/api/extra/generate/stream", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt: fullPrompt, max_length: 900, temperature: 0.6, stop_sequence: ["<|im_end|>", "<|im_start|>"] })
            });
            if (!response.ok) throw new Error(`Ошибка: ${response.status}`);
            
            const reader = response.body.getReader(); const decoder = new TextDecoder("utf-8");
            let fullReply = ""; 
            while (true) {
                const { done, value } = await reader.read();
                if (done) break; 
                const chunk = decoder.decode(value, { stream: true });
                chunk.split('\n').forEach(line => {
                    if (line.startsWith('data: ')) {
                        try {
                            const data = JSON.parse(line.substring(6)); 
                            if (data.token) {
                                fullReply += data.token;
                                document.getElementById(`text-${botMsgId}`).innerText = fullReply;
                                chatBox.scrollTop = chatBox.scrollHeight;
                            }
                        } catch (e) {}
                    }
                });
            }
            fullReply = fullReply.replace("<|im_end|>", "").trim();
            chatHistory.push({ role: "user", content: text });
            chatHistory.push({ role: "assistant", content: fullReply });
            document.getElementById(botMsgId).innerHTML = `<b>ИИ:</b><br>${marked.parse(fullReply)}`;
            chatBox.scrollTop = chatBox.scrollHeight;
        } catch (error) { document.getElementById(botMsgId).innerHTML = `<b>ИИ:</b> <span style="color:red;">Ошибка: ${error.message}</span>`; }
    }

    document.getElementById('check-btn').addEventListener('click', () => {
        const code = document.getElementById('code-input').value;
        if (!code) { alert("Напиши хоть что-нибудь!"); return; }
        
        studentErrors++; 
        
        let lastAiMessage = "Придумай задачу и проверь мой код";
        if (chatHistory.length > 0) {
            for (let i = chatHistory.length - 1; i >= 0; i--) {
                if (chatHistory[i].role === 'assistant') {
                    lastAiMessage = chatHistory[i].content;
                    break;
                }
            }
        }

        let adaptPrompt = "";
        if (studentErrors >= 3) {
            // ДАЕМ РАЗРЕШЕНИЕ НА МИНИ-ПОДСКАЗКИ
            adaptPrompt = "(СИСТЕМА: У студента уже 3+ неудачные попытки. Он расстроен. Ты ОБЯЗАН перейти в режим 'добрый наставник'. Объясни ошибку очень подробно, по шагам. Дай крошечную подсказку по синтаксису (одну строчку), чтобы направить его, но не пиши весь код программы!)";
        } else if (studentErrors === 1) {
            adaptPrompt = "(СИСТЕМА: Это первая проверка. Если есть ошибки — просто укажи на них словами, НЕ ДАВАЯ готового кода.)";
        }

        inputField.value = `Учитель, вот условие задачи, которое ты мне дал ранее:\n"${lastAiMessage}"\n\nА вот мой код:\n\`\`\`cpp\n${code}\n\`\`\`\nПроверь, решает ли мой код ЭТУ задачу? Если нет — укажи на ошибки словами. ${adaptPrompt}`;
        sendMessage();
    });

    document.getElementById('complete-btn').addEventListener('click', () => {
        if (activeTaskNode) {
            activeTaskNode.completed = true; activeTaskNode = null;
            taskPanel.style.display = 'none';
            chatBox.innerHTML += `<div class="msg bot"><b>Система:</b> Задание выполнено! Квадрат стал золотым.</div>`;
        }
    });

    setTimeout(() => { resizeCanvas(); animate(); }, 100);
});