document.addEventListener('DOMContentLoaded', () => {
    // HARDCODED API KEY HERE (Replace with actual key to avoid manual entry)
    const INTEGRATED_API_KEY = "";
    let userBranch = localStorage.getItem('userBranch') || '';
    let userSem = localStorage.getItem('userSem') || '';

    // --- Theme Logic ---
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');
    const themeText = document.getElementById('theme-text');
    const sidebarLogo = document.getElementById('sidebar-logo');
    
    let currentTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', currentTheme);
    updateThemeUI(currentTheme);

    themeToggle.addEventListener('click', () => {
        currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', currentTheme);
        localStorage.setItem('theme', currentTheme);
        updateThemeUI(currentTheme);
    });

    function updateThemeUI(theme) {
        if (theme === 'dark') {
            themeIcon.className = 'ph ph-sun';
            themeText.textContent = 'Light Mode';
        } else {
            themeIcon.className = 'ph ph-moon';
            themeText.textContent = 'Dark Mode';
        }
        updateDynamicLogos();
    }
    
    function updateDynamicLogos() {
        const logoSrc = currentTheme === 'dark' ? 'bput_buddy_logo_dark.png' : 'bput_buddy_logo_light.png';
        if (sidebarLogo) sidebarLogo.src = logoSrc;
        document.querySelectorAll('.dynamic-logo').forEach(img => {
            img.src = logoSrc;
        });
    }

    // --- Sidebar Toggle Logic ---
    const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
    const appLayout = document.getElementById('app-layout');
    const sidebar = document.getElementById('sidebar');
    const sidebarCloseBtn = document.getElementById('sidebar-close-btn');

    if (sidebarToggleBtn && appLayout) {
        sidebarToggleBtn.addEventListener('click', () => {
            if (window.innerWidth <= 768) {
                sidebar.classList.toggle('open');
            } else {
                appLayout.classList.toggle('sidebar-collapsed');
            }
        });
    }

    if (sidebarCloseBtn && sidebar) {
        sidebarCloseBtn.addEventListener('click', () => {
            sidebar.classList.remove('open');
        });
    }

    // --- Chat Logic ---
    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatMessages = document.getElementById('chat-messages');

    appendBotIntro();

    document.getElementById('new-chat-btn').addEventListener('click', () => {
        appendBotIntro();
        if (window.innerWidth <= 768) { sidebar.classList.remove('open'); }
    });

    function appendBotIntro() {
        chatMessages.innerHTML = '';
        const timeStr = formatTime(new Date());
        
        const html = `
        <div class="message-row bot">
            <div class="message-content">
                <div class="bot-label">
                    <img src="bput_buddy_logo_dark.png" class="dynamic-logo" alt="Logo"> BPUT Buddy AI
                </div>
                <div class="message-bubble">
                    👋 Hi! I’m BPUT Buddy AI (Demo). I help with academic queries.<br><br>
                    This is a prototype, so information may not always be 100% accurate.
                </div>
                <div class="msg-meta">
                    <span>${timeStr}</span>
                </div>
            </div>
        </div>`;
        chatMessages.insertAdjacentHTML('beforeend', html);
        updateDynamicLogos();
    }

    // Chips and History Items
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('chip') || e.target.classList.contains('history-item')) {
            const text = e.target.textContent;
            userInput.value = text;
            handleMessageSubmit();
            
            // Auto-collapse mobile sidebar on selection for better UX
            const sidebar = document.getElementById('sidebar');
            if (sidebar && window.innerWidth <= 768) {
                sidebar.classList.remove('open');
            }
        }
    });

    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleMessageSubmit();
    });

    async function handleMessageSubmit(forceFallback = false) {
        const message = userInput.value.trim();
        if (!message) return;

        appendMessage(message, 'user');
        userInput.value = '';

        const typingId = showTypingIndicator();

        let responseObj;
        if (forceFallback) {
            // Smart Routing: Skip API for "safe-demo" chips
            responseObj = { text: generateDummyResponse(message), isDemo: true };
            await new Promise(resolve => setTimeout(resolve, 800)); // Simulate network delay
        } else {
            responseObj = await fetchGeminiResponse(message);
        }
        
        removeTypingIndicator(typingId);
        appendMessage(responseObj.text, 'bot', responseObj.isDemo); 
    }

    function formatTime(date) {
        let hours = date.getHours();
        let minutes = date.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12 || 12;
        minutes = minutes < 10 ? '0' + minutes : minutes;
        return `${hours}:${minutes} ${ampm}`;
    }

    function appendMessage(text, sender, isDemo = false) {
        const row = document.createElement('div');
        row.className = `message-row ${sender}`;
        
        let contentHtml = '';
        const timeStr = formatTime(new Date());

        if (sender === 'bot') {
            const formattedText = text.replace(/\n\n/g, '<br><br>').replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\*(.*?)\*/g, '<em>$1</em>');
            const sourceHtml = isDemo ? `<span class="source-tag">Source: BPUT academic guidelines (Offline Demo)</span>` : '';
            const labelText = isDemo ? 'AI Mode: Demo' : 'AI Mode: Live';
            const labelColor = isDemo ? 'var(--text-secondary)' : '#10b981';
            
            contentHtml = `
            <div class="message-content">
                <div class="bot-label">
                    <img src="" class="dynamic-logo" alt="Logo"> BPUT Buddy AI
                    <span style="font-size: 0.7rem; font-weight: 500; font-style: normal; margin-left: 0.5rem; color: ${labelColor}; padding: 2px 6px; background: var(--bg-input); border-radius: 4px; border: 1px solid var(--border-color);">[${labelText}]</span>
                </div>
                <div class="message-bubble">
                    ${formattedText}
                    ${sourceHtml}
                </div>
                <div class="msg-meta">
                    <span>${timeStr}</span>
                </div>
            </div>`;
        } else {
            contentHtml = `
            <div class="message-content">
                <div class="message-bubble">
                    ${escapeHTML(text)}
                </div>
                <div class="msg-meta user-meta">
                    <span style="font-style:italic">You</span>
                    <span>${timeStr}</span>
                </div>
            </div>`;
        }
        
        row.innerHTML = contentHtml;
        chatMessages.appendChild(row);
        updateDynamicLogos();
        scrollToBottom();
    }

    function showTypingIndicator() {
        const id = 'typing-' + Date.now();
        const row = document.createElement('div');
        row.className = 'message-row bot';
        row.id = id;
        
        row.innerHTML = `
        <div class="message-content">
            <div class="bot-label">
                <img src="" class="dynamic-logo" alt="Logo"> BPUT Buddy AI
            </div>
            <div class="message-bubble">
                <span style="font-style:italic; font-size: 0.9rem; margin-right: 0.5rem;">Thinking</span>
                <div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>
            </div>
        </div>`;
        chatMessages.appendChild(row);
        updateDynamicLogos();
        scrollToBottom();
        return id;
    }

    function removeTypingIndicator(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
    }

    function generateDummyResponse(query) {
        let ans = getDummyAnswer(query);
        if (userBranch && userSem) {
            return `*For ${userBranch.toUpperCase()} Semester ${userSem} student:*\n\n` + ans;
        }
        return ans;
    }

    function getDummyAnswer(query) {
        const q = query.toLowerCase();
        
        if (q === 'hi' || q === 'hello' || q === 'hey' || q === 'hi!' || q === 'hello!') {
            return "👋 Hi! I’m BPUT Buddy AI (Demo). I help with academic queries.\n\nThis is a prototype, so information may not always be 100% accurate.";
        }
        if (q.includes('sgpa') || q.includes('grade')) return "SGPA (Semester Grade Point Average) is calculated using:\nSGPA = Σ(Credit × Grade Point) / Σ Total Credits.\nGrades like O, E, A, B correspond to specific grade points.";
        if (q.includes('pass') || q.includes('passing') || q.includes('mark')) return "To pass a subject in BPUT, a student must secure at least 40% marks overall (internal + external) and meet minimum criteria in theory/practical separately.";
        if (q.includes('backlog') || q.includes('fail')) return "If a student fails in a subject, it is considered a backlog. Students can reappear in future exams, but must clear all backlogs within the maximum academic duration.";
        if (q.includes('duration') || q.includes('year limit')) return "A student must complete the B.Tech degree within a maximum duration of 8 years from the date of admission.";
        if (q.includes('grace')) return "Grace marks may be awarded to help students pass if they are close to the passing marks, as per university academic rules.";
        
        const branchMatch = q.match(/(cse|ece|mech|civil|ee|electrical|mechanical|electronics|computer science)/i);
        const semMatch = q.match(/([1-8])(?:st|nd|rd|th)?\s*sem/i);
        
        if ((q.includes('syllabus') || q.includes('subject')) && branchMatch && semMatch) {
            let bCode = 'cse';
            if (branchMatch[1].toLowerCase().includes('ece') || branchMatch[1].toLowerCase().includes('electronic')) bCode = 'ece';
            if (branchMatch[1].toLowerCase().includes('mech')) bCode = 'mech';
            if (branchMatch[1].toLowerCase().includes('civil')) bCode = 'civil';
            if (branchMatch[1].toLowerCase().includes('ee') || branchMatch[1].toLowerCase().includes('electric')) bCode = 'ee';
            
            const sCode = semMatch[1];
            
            setTimeout(() => {
                if(window.openStudentTools) window.openStudentTools('tab-syllabus', bCode, sCode);
            }, 800);
            return `Opening the Syllabus Viewer for **${branchMatch[1].toUpperCase()} Semester ${sCode}**...`;
        }

        if (q.includes('show subjects with labs') || q.includes('which labs are in') || q.includes('lab subjects in')) {
            const semMatchLab = q.match(/([1-8])(?:st|nd|rd|th)?\s*sem/i);
            const sCode = semMatchLab ? semMatchLab[1] : '1';
            
            setTimeout(() => {
                if(window.openStudentTools) window.openStudentTools('tab-syllabus', 'cse', sCode);
            }, 800);
            return `Opening the Syllabus Viewer to show separated Theory and Lab subjects for **Semester ${sCode}**...`;
        }

        if (q.includes('attendance') && branchMatch && semMatch) {
            let bCode = 'cse';
            if (branchMatch[1].toLowerCase().includes('ece')) bCode = 'ece';
            if (branchMatch[1].toLowerCase().includes('mech')) bCode = 'mech';
            if (branchMatch[1].toLowerCase().includes('civil')) bCode = 'civil';
            if (branchMatch[1].toLowerCase().includes('ee') || branchMatch[1].toLowerCase().includes('electric')) bCode = 'ee';
            
            const sCode = semMatch[1];
            
            setTimeout(() => {
                if(window.openStudentTools) window.openStudentTools('tab-attendance', bCode, sCode);
            }, 800);
            return `Opening the Attendance Tracker for **${branchMatch[1].toUpperCase()} Semester ${sCode}**...`;
        }

        if (q.includes('check attendance') || q.includes('attendance percentage') || q.includes('track attendance') || q.includes('my attendance')) {
            setTimeout(() => {
                if(window.openStudentTools) window.openStudentTools('tab-attendance');
            }, 800);
            return "Opening the **Attendance Tracker**. You can track your subject-wise attendance!";
        }
        
        if (q.includes('add subject') || q.includes('my subjects')) {
            setTimeout(() => {
                if(window.openStudentTools) window.openStudentTools('tab-my-subjects');
            }, 800);
            return "Opening **My Subjects**. You can add custom subjects here!";
        }
        
        if (q.includes('syllabus') || q.includes('subject' )) {
            setTimeout(() => {
                if(window.openStudentTools) window.openStudentTools('tab-syllabus');
            }, 800);
            return "Opening the **Syllabus Viewer**.";
        }
        
        if (q.includes('attendance')) return "Students are generally required to maintain at least 75% attendance to be eligible to appear in exams.";
        if (q.includes('internal')) return "Internal marks are based on assignments, class tests, and attendance, and contribute to the final score.";
        if (q.includes('exam') || q.includes('deadline')) return "BPUT mandates strict adherence to exam schedules and form deadlines via the student portal. Remember, a minimum of 75% attendance is strictly enforced before admit cards are issued.";
        
        return "Sorry, I can answer only BPUT-related academic queries in this demo version.";
    }

    // --- SGPA CALCULATOR ---
    const sgpaBtn = document.getElementById('header-sgpa-btn');
    const sgpaModal = document.getElementById('sgpa-modal');
    const closeSgpa = document.getElementById('close-sgpa');
    const sgpaRows = document.getElementById('sgpa-rows');
    const labRows = document.getElementById('lab-rows');
    const addSubjectBtn = document.getElementById('add-subject-btn');
    const addLabBtn = document.getElementById('add-lab-btn');
    const calculateBtn = document.getElementById('calculate-btn');
    const sgpaScoreDiv = document.getElementById('sgpa-score');
    
    const gradesMap = { 'O': 10, 'E': 9, 'A': 8, 'B': 7, 'C': 6, 'D': 5, 'F': 0, 'M': 0, 'S': 0 };

    if (sgpaBtn && sgpaModal) {
        sgpaBtn.addEventListener('click', () => { 
            sgpaModal.classList.remove('hidden');
            if(sgpaRows.children.length === 0) {
                createSgpaRow(); createSgpaRow(); 
            }
            if(labRows.children.length === 0) {
                createLabRow();
            }
        });
    }
    if (closeSgpa && sgpaModal) {
        closeSgpa.addEventListener('click', () => { sgpaModal.classList.add('hidden'); });
    }

    function createSgpaRow() {
        const row = document.createElement('div');
        row.className = 'sgpa-row';
        row.innerHTML = `
            <input type="text" class="sgpa-input" placeholder="Theory Subject" style="flex:2;">
            <input type="number" class="sgpa-input credits-input" placeholder="Cr" min="1" max="10">
            <select class="sgpa-input grade-input">
                <option value="">Gr</option>
                <option value="O">O(10)</option>
                <option value="E">E(9)</option>
                <option value="A">A(8)</option>
                <option value="B">B(7)</option>
                <option value="C">C(6)</option>
                <option value="D">D(5)</option>
                <option value="F">F(0)</option>
            </select>
            <button class="remove-row-btn" title="Remove Subject"><i class="ph ph-trash"></i></button>
        `;
        row.querySelector('.remove-row-btn').addEventListener('click', () => row.remove());
        sgpaRows.appendChild(row);
    }

    function createLabRow() {
        const row = document.createElement('div');
        row.className = 'sgpa-row';
        row.innerHTML = `
            <input type="text" class="sgpa-input" placeholder="Lab Subject" style="flex:2; border-color: rgba(59, 130, 246, 0.4);">
            <input type="number" class="sgpa-input credits-input" placeholder="Cr" min="1" max="10">
            <select class="sgpa-input grade-input">
                <option value="">Gr</option>
                <option value="O">O(10)</option>
                <option value="E">E(9)</option>
                <option value="A">A(8)</option>
                <option value="B">B(7)</option>
                <option value="C">C(6)</option>
                <option value="D">D(5)</option>
                <option value="F">F(0)</option>
            </select>
            <button class="remove-row-btn" title="Remove Lab"><i class="ph ph-trash"></i></button>
        `;
        row.querySelector('.remove-row-btn').addEventListener('click', () => row.remove());
        labRows.appendChild(row);
    }

    if (addSubjectBtn) { addSubjectBtn.addEventListener('click', createSgpaRow); }
    if (addLabBtn) { addLabBtn.addEventListener('click', createLabRow); }

    if (calculateBtn) {
        calculateBtn.addEventListener('click', () => {
            let totalCredits = 0;
            let totalPoints = 0;
            let hasError = false;

            const theoryRows = sgpaRows.querySelectorAll('.sgpa-row');
            const lRows = labRows.querySelectorAll('.sgpa-row');
            
            const processRow = (row) => {
                const creditText = row.querySelector('.credits-input').value;
                const credit = parseFloat(creditText);
                const grade = row.querySelector('.grade-input').value;

                if (creditText !== "" && grade !== "") {
                    totalCredits += credit;
                    totalPoints += (credit * gradesMap[grade]);
                } else if (creditText !== "" || grade !== "") {
                    hasError = true;
                }
            };

            theoryRows.forEach(processRow);
            lRows.forEach(processRow);

            if (totalCredits === 0 && !hasError) {
                alert("Please enter credits and grade for at least one subject to calculate."); return;
            }
            if (hasError) {
                alert("Please fill both Cr and Gr for any row you started typing in."); return;
            }

            const sgpa = (totalPoints / totalCredits).toFixed(2);
            sgpaScoreDiv.innerHTML = `Total Credits: <span style="font-size: 1.2rem; color: var(--text-primary); margin-right: 1rem;">${totalCredits}</span> Your SGPA is: <span>${sgpa}</span>`;
            sgpaScoreDiv.classList.remove('hidden');
        });
    }

    // --- STUDENT TOOLS MULTI-TAB MODAL ---
    const studentToolsModal = document.getElementById('student-tools-modal');
    const closeTools = document.getElementById('close-student-tools');
    const toolsBranch = document.getElementById('tools-branch-select');
    const toolsSem = document.getElementById('tools-sem-select');
    
    // Tab switching
    const toolTabs = document.querySelectorAll('.tool-tab');
    const tabContents = document.querySelectorAll('.tool-tab-content');
    
    // Header Buttons
    const headerSyllabusBtn = document.getElementById('header-syllabus-btn');
    const headerAttendanceBtn = document.getElementById('header-attendance-btn');
    
    // Custom Subjects logic
    const customSubjects = {}; // { branchId: { semId: [ { name, type, credit: 0 } ] } }
    let attendanceData = {};
    
    function switchTab(tabId) {
        toolTabs.forEach(t => {
            t.classList.toggle('active', t.getAttribute('data-target') === tabId);
        });
        tabContents.forEach(c => {
            if (c.id === tabId) {
                c.classList.remove('hidden');
            } else {
                c.classList.add('hidden');
            }
        });
        renderActiveTab();
    }
    
    toolTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            switchTab(tab.getAttribute('data-target'));
        });
    });

    if (closeTools) closeTools.addEventListener('click', () => studentToolsModal.classList.add('hidden'));
    
    if (headerSyllabusBtn) headerSyllabusBtn.addEventListener('click', () => {
        studentToolsModal.classList.remove('hidden');
        switchTab('tab-syllabus');
    });
    if (headerAttendanceBtn) headerAttendanceBtn.addEventListener('click', () => {
        studentToolsModal.classList.remove('hidden');
        switchTab('tab-attendance');
    });

    if (toolsBranch) toolsBranch.addEventListener('change', renderActiveTab);
    if (toolsSem) toolsSem.addEventListener('change', renderActiveTab);

    // Global Syllabus Data mapping (BPUT Structure: 6 Theory + 4 Labs)
    const bputSyllabus = {
        "cse": {
            "1": {
                "theory": [
                    { "name": "Mathematics-I", "credits": 4 },
                    { "name": "Physics", "credits": 3 },
                    { "name": "Basic Electrical Engg", "credits": 3 },
                    { "name": "Programming in C", "credits": 3 },
                    { "name": "English", "credits": 2 },
                    { "name": "Engineering Mechanics", "credits": 3 }
                ],
                "labs": [
                    { "name": "Physics Lab", "credits": 2 },
                    { "name": "Electrical Lab", "credits": 2 },
                    { "name": "C Programming Lab", "credits": 2 },
                    { "name": "Workshop Practice", "credits": 2 }
                ]
            },
            "3": {
                "theory": [
                    { "name": "Data Structures", "credits": 4 },
                    { "name": "Discrete Mathematics", "credits": 3 },
                    { "name": "Digital Logic Design", "credits": 3 },
                    { "name": "Object Oriented Programming", "credits": 3 },
                    { "name": "Computer Organization", "credits": 3 },
                    { "name": "Environmental Studies", "credits": 2 }
                ],
                "labs": [
                    { "name": "Data Structures Lab", "credits": 2 },
                    { "name": "OOP Lab", "credits": 2 },
                    { "name": "Digital Lab", "credits": 2 },
                    { "name": "Workshop / Skill Lab", "credits": 2 }
                ]
            }
        },
        "ece": {
            "3": {
                "theory": [
                    { "name": "Network Theory", "credits": 4 },
                    { "name": "Analog Electronics", "credits": 3 },
                    { "name": "Signals & Systems", "credits": 3 },
                    { "name": "Digital Circuits", "credits": 3 },
                    { "name": "Mathematics - III", "credits": 3 },
                    { "name": "Economics for Engineers", "credits": 2 }
                ],
                "labs": [
                    { "name": "Analog Electronics Lab", "credits": 2 },
                    { "name": "Signals Lab", "credits": 2 },
                    { "name": "Digital Circuits Lab", "credits": 2 },
                    { "name": "PCB Design Lab", "credits": 2 }
                ]
            }
        },
        "ee": {
            "3": {
                "theory": [
                    { "name": "Electrical Circuit Analysis", "credits": 4 },
                    { "name": "Electrical Machines - I", "credits": 3 },
                    { "name": "Electromagnetic Fields", "credits": 3 },
                    { "name": "Analog Electronics", "credits": 3 },
                    { "name": "Mathematics - III", "credits": 3 },
                    { "name": "Environmental Studies", "credits": 2 }
                ],
                "labs": [
                    { "name": "Circuits Lab", "credits": 2 },
                    { "name": "Machines Lab", "credits": 2 },
                    { "name": "Analog Lab", "credits": 2 },
                    { "name": "Simulation Lab", "credits": 2 }
                ]
            }
        },
        "civil": {
            "3": {
                "theory": [
                    { "name": "Mechanics of Solids", "credits": 4 },
                    { "name": "Surveying - I", "credits": 3 },
                    { "name": "Fluid Mechanics", "credits": 3 },
                    { "name": "Engineering Geology", "credits": 3 },
                    { "name": "Mathematics - III", "credits": 3 },
                    { "name": "Civil Engineering Materials", "credits": 2 }
                ],
                "labs": [
                    { "name": "Surveying Lab", "credits": 2 },
                    { "name": "Geology Lab", "credits": 2 },
                    { "name": "Solid Mechanics Lab", "credits": 2 },
                    { "name": "Material Testing Lab", "credits": 2 }
                ]
            }
        }
    };

    function getCombinedSubjects(branch, sem) {
        let baseSubjects = [];
        const bData = bputSyllabus[branch] && bputSyllabus[branch][sem];
        if (bData) {
            baseSubjects = [
                ...(bData.theory || []).map(s => ({ ...s, type: 'Theory' })),
                ...(bData.labs || []).map(s => ({ ...s, type: 'Lab' }))
            ];
        }
        let customArr = (customSubjects[branch] && customSubjects[branch][sem]) ? customSubjects[branch][sem] : [];
        return [...baseSubjects, ...customArr];
    }

    function renderActiveTab() {
        if (!studentToolsModal || studentToolsModal.classList.contains('hidden')) return;
        const activeTabStr = document.querySelector('.tool-tab.active')?.getAttribute('data-target');
        if (activeTabStr === 'tab-syllabus') renderSyllabus();
        else if (activeTabStr === 'tab-custom-subjects') renderCustomSubjects();
        else if (activeTabStr === 'tab-attendance') renderAttendanceCards();
    }
    
    // Custom Subjects rendering
    const addSubForm = document.getElementById('add-subject-form');
    const custSubContainer = document.getElementById('custom-subjects-container');
    
    if (addSubForm) {
        addSubForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const b = toolsBranch.value;
            const s = toolsSem.value;
            const nameEl = document.getElementById('custom-subject-name');
            const typeEl = document.getElementById('custom-subject-type');
            if(!nameEl || !nameEl.value) return;
            
            if (!customSubjects[b]) customSubjects[b] = {};
            if (!customSubjects[b][s]) customSubjects[b][s] = [];
            
            customSubjects[b][s].push({ name: nameEl.value.trim(), type: typeEl.value, credit: 0, isCustom: true });
            nameEl.value = '';
            renderCustomSubjects();
        });
    }

    function renderCustomSubjects() {
        if (!custSubContainer) return;
        const b = toolsBranch.value;
        const s = toolsSem.value;
        custSubContainer.innerHTML = '';
        
        let arr = (customSubjects[b] && customSubjects[b][s]) ? customSubjects[b][s] : [];
        if (arr.length === 0) {
            custSubContainer.innerHTML = `<div class="placeholder-msg">No custom subjects added for this semester.</div>`;
            return;
        }
        
        arr.forEach((sub, i) => {
            const card = document.createElement('div');
            card.className = 'subject-card';
            card.innerHTML = `
                <div class="subject-info">
                    <h3>${sub.name}</h3>
                </div>
                <div style="display:flex; gap:0.5rem; align-items:center;">
                    <div class="type-badge ${sub.type === 'Theory' ? 'type-theory' : (sub.type==='Lab'?'type-lab':'type-project')}">${sub.type}</div>
                    <button class="remove-row-btn" data-index="${i}"><i class="ph ph-trash"></i></button>
                </div>
            `;
            custSubContainer.appendChild(card);
        });
        
        custSubContainer.querySelectorAll('.remove-row-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                let idx = e.currentTarget.getAttribute('data-index');
                customSubjects[b][s].splice(idx, 1);
                renderCustomSubjects();
            });
        });
    }

    // Attendance Rendering
    const attContainer = document.getElementById('attendance-subjects-container');
    const attScoreObj = document.getElementById('overall-attendance-score');
    
    function updateOverallAttendance(b, s) {
        let totalH = 0; let totalA = 0;
        if(attendanceData[b] && attendanceData[b][s]) {
            Object.values(attendanceData[b][s]).forEach(d => {
               totalH += (parseInt(d.total)||0);
               totalA += (parseInt(d.attended)||0);
            });
        }
        let perc = '--';
        if(totalH > 0) perc = ((totalA/totalH)*100).toFixed(1);
        if(attScoreObj) {
            attScoreObj.innerHTML = `Overall: <span style="font-size:1.1rem; color:${perc!=='--' && perc>=75 ? '#10b981' : (perc>=60?'#f59e0b':'#ef4444')}">${perc}</span>%`;
        }
    }

    function renderAttendanceCards() {
        if (!attContainer) return;
        const b = toolsBranch.value;
        const s = toolsSem.value;
        attContainer.innerHTML = '';
        const combined = getCombinedSubjects(b, s);
        if(combined.length === 0) {
            attContainer.innerHTML = `<div class="placeholder-msg">No subjects found for this semester. Add custom subjects in "My Subjects".</div>`;
            updateOverallAttendance(b, s);
            return;
        }

        if(!attendanceData[b]) attendanceData[b] = {};
        if(!attendanceData[b][s]) attendanceData[b][s] = {};

        combined.forEach(sub => {
            if(!attendanceData[b][s][sub.name]) attendanceData[b][s][sub.name] = { total:'', attended:'' };
            const d = attendanceData[b][s][sub.name];
            
            let p=0, pStr='0%', cCl='text-red', pCl='progress-red';
            let tot = parseInt(d.total), att = parseInt(d.attended);
            if(!isNaN(tot) && tot>0 && !isNaN(att)) {
                p = (att/tot)*100; pStr=p.toFixed(1)+'%';
                if(p>=75){ cCl='text-green'; pCl='progress-green'; }
                else if(p>=60){ cCl='text-yellow'; pCl='progress-yellow'; }
            } else { pStr='--%'; pCl=''; }
            
            const card = document.createElement('div');
            card.className = 'attendance-card';
            card.innerHTML = `
                <div class="attendance-card-header">
                    <div class="attendance-subject-name">${sub.name} <span style="font-size:0.75rem; color:var(--text-secondary);">(${sub.type})</span></div>
                    <div class="attendance-percentage ${pStr!=='--%'?cCl:''}">${pStr}</div>
                </div>
                <div class="attendance-progress-container">
                    <div class="attendance-progress-bar ${pCl}" style="width:${pStr!=='--%'?Math.min(p,100)+'%':'0%'}"></div>
                </div>
                <div class="attendance-req-msg"></div>
                <div class="attendance-inputs">
                    <div class="attendance-input-group"><label>Total Classes</label><input type="number" class="a-tot" value="${d.total}" min="0"></div>
                    <div class="attendance-input-group"><label>Attended</label><input type="number" class="a-att" value="${d.attended}" min="0"></div>
                </div>
            `;
            const iT = card.querySelector('.a-tot'), iA = card.querySelector('.a-att');
            const upd = () => {
                let t = parseInt(iT.value), a = parseInt(iA.value);
                if(!isNaN(t) && !isNaN(a) && a>t){ a=t; iA.value=a; }
                attendanceData[b][s][sub.name] = { total:isNaN(t)?'':t, attended:isNaN(a)?'':a };
                let cp=0, cpS='--%', cC='text-red', cP='progress-red';
                let neededHTML = "";
                if(!isNaN(t) && t>0 && !isNaN(a)){
                    cp=(a/t)*100; cpS=cp.toFixed(1)+'%';
                    if(cp>=75){cC='text-green';cP='progress-green'; neededHTML = `<div style="font-size: 0.75rem; color: #10b981; margin-top: 0.25rem;">Attendance is safe!</div>`;}
                    else if(cp>=60){cC='text-yellow';cP='progress-yellow';}
                    if (cp < 75) {
                        let needed = Math.max(0, Math.ceil((3 * t) - (4 * a)));
                        neededHTML = `<div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 0.25rem;">Need <strong>${needed}</strong> more classes to reach 75%</div>`;
                    }
                }
                const pe = card.querySelector('.attendance-percentage'), pb = card.querySelector('.attendance-progress-bar');
                pe.textContent=cpS; pe.className='attendance-percentage '+(cpS!=='--%'?cC:'');
                pb.style.width=cpS!=='--%'?Math.min(cp,100)+'%':'0%'; pb.className='attendance-progress-bar '+(cpS!=='--%'?cP:'');
                
                let reqDiv = card.querySelector('.attendance-req-msg');
                if (reqDiv) reqDiv.innerHTML = neededHTML;

                updateOverallAttendance(b, s);
            };
            iT.addEventListener('input', upd); iA.addEventListener('input', upd);
            attContainer.appendChild(card);
        });
        updateOverallAttendance(b,s);
    }

    // Syllabus Rendering
    const sylCont = document.getElementById('syllabus-content');
    function renderSyllabus() {
        if(!sylCont) return;
        const b = toolsBranch.value;
        const s = toolsSem.value;
        sylCont.innerHTML = '';
        
        const bData = bputSyllabus[b] && bputSyllabus[b][s];
        const customArr = (customSubjects[b] && customSubjects[b][s]) ? customSubjects[b][s] : [];
        
        let theoryArr = [];
        let labArr = [];
        
        if (bData) {
            theoryArr = [...(bData.theory || [])];
            labArr = [...(bData.labs || [])];
        }
        
        // Distribute custom subjects
        customArr.forEach(cs => {
            if (cs.type === 'Theory') theoryArr.push(cs);
            else labArr.push(cs);
        });

        if (theoryArr.length === 0 && labArr.length === 0) {
            sylCont.innerHTML = `<div class="placeholder-msg">No syllabus subjects found for ${b.toUpperCase()} Semester ${s}.</div>`; 
            return;
        }

        // Render Theory
        if (theoryArr.length > 0) {
            sylCont.insertAdjacentHTML('beforeend', `<div class="syllabus-section-title theory"><i class="ph ph-book-open"></i> 📘 Theory Subjects (${theoryArr.length})</div>`);
            theoryArr.forEach(sub => {
                sylCont.insertAdjacentHTML('beforeend', `
                    <div class="subject-card">
                        <div class="subject-info">
                            <h3>${sub.name}</h3>
                            <div class="subject-meta">${sub.credits || 0} Credits ${sub.isCustom ? '(Custom)' : ''}</div>
                        </div>
                        <div class="type-badge type-theory">Theory</div>
                    </div>
                `);
            });
        }

        // Render Labs
        if (labArr.length > 0) {
            sylCont.insertAdjacentHTML('beforeend', `<div class="syllabus-section-title lab" style="margin-top: 1.5rem;"><i class="ph ph-flask"></i> 🧪 Lab Subjects (${labArr.length})</div>`);
            labArr.forEach(sub => {
                sylCont.insertAdjacentHTML('beforeend', `
                    <div class="subject-card">
                        <div class="subject-info">
                            <h3>${sub.name}</h3>
                            <div class="subject-meta">${sub.credits || 0} Credits ${sub.isCustom ? '(Custom)' : ''}</div>
                        </div>
                        <div class="type-badge type-lab">Lab</div>
                    </div>
                `);
            });
        }
    }

    // "Send to Chat" logic
    const sendToChatBtn = document.getElementById('send-syllabus-to-chat');
    if (sendToChatBtn) {
        sendToChatBtn.addEventListener('click', () => {
            const b = toolsBranch.value.toUpperCase();
            const s = toolsSem.value;
            const bData = bputSyllabus[toolsBranch.value] && bputSyllabus[toolsBranch.value][s];
            if (!bData) return;

            const tNames = bData.theory.map(t => t.name).join(', ');
            const lNames = bData.labs.map(l => l.name).join(', ');
            
            userInput.value = `Tell me important topics and preparation tips for ${b} Sem ${s} subjects: ${tNames}. Also mention these labs: ${lNames}.`;
            studentToolsModal.classList.add('hidden');
            handleMessageSubmit();
        });
    }

    window.openStudentTools = function(tabId, bCode, sCode) {
        if(studentToolsModal) studentToolsModal.classList.remove('hidden');
        if(bCode && toolsBranch) toolsBranch.value = bCode;
        if(sCode && toolsSem) toolsSem.value = sCode;
        if(tabId) switchTab(tabId);
        else renderActiveTab();
    }

    // --- NOTICES LOGIC ---
    const noticesBtn = document.getElementById('header-notices-btn');
    const noticesModal = document.getElementById('notices-modal');
    const closeNotices = document.getElementById('close-notices');

    if (noticesBtn && noticesModal) {
        noticesBtn.addEventListener('click', () => { noticesModal.classList.remove('hidden'); });
    }
    if (closeNotices && noticesModal) {
        closeNotices.addEventListener('click', () => { noticesModal.classList.add('hidden'); });
    }

    // --- SETTINGS & API KEY LOGIC ---
    const settingsBtn = document.getElementById('settings-btn');
    const settingsModal = document.getElementById('settings-modal');
    const closeSettings = document.getElementById('close-settings');
    const apiKeyInput = document.getElementById('api-key-input');
    const modelInput = document.getElementById('model-input');
    const saveSettingsBtn = document.getElementById('save-settings-btn');

    let geminiApiKey = localStorage.getItem('geminiApiKey') || INTEGRATED_API_KEY;
    let geminiModel = localStorage.getItem('geminiModel') || 'gemini-flash-latest';

    function updateStatusBadge() {
        const badge = document.getElementById('ai-status-badge');
        if (!badge) return;
        if (geminiApiKey && geminiApiKey.trim() !== "") {
            badge.innerHTML = "🟢 Online";
            badge.style.color = "#10b981";
        } else {
            badge.innerHTML = "🟡 Demo Mode";
            badge.style.color = "var(--text-secondary)";
        }
    }
    updateStatusBadge();

    if (settingsBtn && settingsModal) {
        settingsBtn.addEventListener('click', () => {
            apiKeyInput.value = geminiApiKey;
            if (modelInput) modelInput.value = geminiModel;
            settingsModal.classList.remove('hidden');
            if (window.innerWidth <= 768) { sidebar.classList.remove('open'); }
        });
    }
    if (closeSettings && settingsModal) {
        closeSettings.addEventListener('click', () => { settingsModal.classList.add('hidden'); });
    }
    if (saveSettingsBtn) {
        saveSettingsBtn.addEventListener('click', () => {
            geminiApiKey = apiKeyInput.value.trim() || INTEGRATED_API_KEY;
            if (modelInput) geminiModel = modelInput.value.trim() || 'gemini-flash-latest';
            localStorage.setItem('geminiApiKey', geminiApiKey);
            localStorage.setItem('geminiModel', geminiModel);
            settingsModal.classList.add('hidden');
            updateStatusBadge();
            appendMessage(`System: Settings saved! Using model: ${geminiModel}`, 'bot', true);
            scrollToBottom();
        });
    }

    async function fetchGeminiResponse(userMessage) {
        if (!geminiApiKey || geminiApiKey.trim() === "") {
            // Give a slight delay to simulate processing for dummy responses
            await new Promise(resolve => setTimeout(resolve, 800));
            return { text: generateDummyResponse(userMessage), isDemo: true };
        }

        try {
            let systemPrompt = "You are BPUT Buddy AI, a smart academic assistant.";
            if (userBranch && userSem) {
                systemPrompt += ` The user is a ${userBranch} student in Semester ${userSem}. Personalize your advice.`;
            }
            systemPrompt += " Provide helpful, accurate, and concise answers to this user query: " + userMessage;

            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiApiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ role: "user", parts: [{ text: systemPrompt }] }]
                })
            });

            const data = await response.json();
            
            if (data.error) {
                console.error('Gemini API Error:', data.error);
                return { text: `⚠️ Live AI is temporarily unavailable. Switching to demo mode.\n\n` + generateDummyResponse(userMessage), isDemo: true };
            }

            if (data.candidates && data.candidates[0] && data.candidates[0].content) {
                return { text: data.candidates[0].content.parts[0].text, isDemo: false };
            }

            return { text: "Sorry, I couldn't generate a response from the API. Please check your API key.", isDemo: true };
        } catch (err) {
            console.error('Network/Fetch error:', err);
            return { text: `⚠️ Live AI is temporarily unavailable. Switching to demo mode.\n\n` + generateDummyResponse(userMessage), isDemo: true };
        }
    }

    // --- NEW MODALS & BUTTONS LOCIC ---

    // Onboarding Modal
    const onboardingModal = document.getElementById('onboarding-modal');
    const saveOnboardingBtn = document.getElementById('save-onboarding-btn');
    const obBranch = document.getElementById('onboarding-branch');
    const obSem = document.getElementById('onboarding-sem');
    
    if (!userBranch || !userSem) {
        if (onboardingModal) onboardingModal.classList.remove('hidden');
    }
    
    if (saveOnboardingBtn) {
        saveOnboardingBtn.addEventListener('click', () => {
            if (obBranch.value && obSem.value) {
                userBranch = obBranch.value;
                userSem = obSem.value;
                localStorage.setItem('userBranch', userBranch);
                localStorage.setItem('userSem', userSem);
                onboardingModal.classList.add('hidden');
            } else {
                alert("Please select both branch and semester.");
            }
        });
    }

    // Project Info Modal
    const projectInfoBtn = document.getElementById('project-info-btn');
    const projectInfoModal = document.getElementById('project-info-modal');
    const closeProjectInfo = document.getElementById('close-project-info');

    if (projectInfoBtn && projectInfoModal) {
        projectInfoBtn.addEventListener('click', () => { projectInfoModal.classList.remove('hidden'); });
    }
    if (closeProjectInfo && projectInfoModal) {
        closeProjectInfo.addEventListener('click', () => { projectInfoModal.classList.add('hidden'); });
    }

    // Live AI Demo Button
    const liveAiDemoBtn = document.getElementById('live-ai-demo-btn');
    if (liveAiDemoBtn) {
        liveAiDemoBtn.addEventListener('click', () => {
            if (!geminiApiKey || geminiApiKey.trim() === "") {
                alert("Please add an API key in 'Connect AI' to try Real AI.");
                if(settingsModal) settingsModal.classList.remove('hidden');
                return;
            }
            userInput.value = "Give me a quick 2-sentence study tip for my semester.";
            handleMessageSubmit();
        });
    }

    // Clear Chat Button
    const clearChatBtn = document.getElementById('clear-chat-btn');
    if (clearChatBtn) {
        clearChatBtn.addEventListener('click', () => {
             chatMessages.innerHTML = '';
             appendBotIntro();
        });
    }

    // Suggestion Chips Data & Rendering
    const chipGroups = {
        "study-chips": [
            { text: "Important questions for Data Structures", type: "ai-demo" },
            { text: "Explain OS deadlock simply", type: "ai-demo" },
            { text: "2-day exam study plan", type: "ai-demo" }
        ],
        "tools-chips": [
            { text: "Calculate my SGPA", type: "safe-demo" },
            { text: "Check attendance requirement", type: "safe-demo" },
            { text: "Show grading system", type: "safe-demo" }
        ],
        "rules-chips": [
            { text: "What is passing criteria?", type: "safe-demo" },
            { text: "How many backlogs allowed?", type: "safe-demo" },
            { text: "Degree duration rules", type: "safe-demo" }
        ],
        "career-chips": [
            { text: "How to prepare for placements?", type: "ai-demo" },
            { text: "Best roadmap for CSE student", type: "ai-demo" },
            { text: "Skills needed for software job", type: "ai-demo" }
        ]
    };

    let chipCooldown = false;

    function renderSuggestionChips() {
        Object.keys(chipGroups).forEach(groupId => {
            const container = document.getElementById(groupId);
            if (!container) return;
            container.innerHTML = '';
            
            chipGroups[groupId].forEach(chipData => {
                const btn = document.createElement('button');
                btn.className = 'chip';
                btn.textContent = chipData.text;
                btn.setAttribute('data-type', chipData.type);
                
                // Highlight logic
                const highlights = ["What is passing criteria?", "Calculate my SGPA", "Explain OS deadlock simply"];
                if (highlights.includes(chipData.text)) {
                    btn.classList.add('highlight');
                }

                btn.addEventListener('click', () => {
                    if (chipCooldown) return;
                    
                    userInput.value = chipData.text;
                    
                    // Interaction Guard
                    chipCooldown = true;
                    document.querySelectorAll('.chip').forEach(c => c.classList.add('disabled'));
                    
                    setTimeout(() => {
                        chipCooldown = false;
                        document.querySelectorAll('.chip').forEach(c => c.classList.remove('disabled'));
                    }, 2500);

                    // Auto-send
                    handleMessageSubmit(chipData.type === 'safe-demo');
                    
                    // Focus remains in chat
                    userInput.focus();
                    
                    // Close sidebar on mobile after selection
                    if (window.innerWidth <= 768) {
                        sidebar.classList.remove('open');
                    }
                });
                
                container.appendChild(btn);
            });
        });
    }

    renderSuggestionChips();
});
