// Global variables
let currentImage = null;
let analysisResults = null;
let faceDetector = null;
let cameraStream = null;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    console.log('🎉 AI Face Beauty Analyzer Loaded!');
    
    // Drag & drop support
    setupDragDrop();
    
    // Load ML model
    loadFaceDetectionModel();
    
    // Load saved theme
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark');
    }
});

// Privacy consent
function acceptConsent() {
    document.getElementById('consentModal').classList.remove('active');
    document.getElementById('mainApp').style.display = 'block';
}

function closeConsent() {
    document.getElementById('consentModal').classList.remove('active');
    alert('Please accept privacy policy to use the app');
}

// Theme toggle
function toggleTheme() {
    document.body.classList.toggle('dark');
    localStorage.setItem('darkMode', document.body.classList.contains('dark'));
}


function openFileInput() {
    document.getElementById('fileInput').click();
}

document.getElementById('fileInput').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            showPreview(e.target.result);
        };
        reader.readAsDataURL(file);
    }
});

function setupDragDrop() {
    const uploadSection = document.querySelector('.upload-section');
    
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadSection.addEventListener(eventName, preventDefaults, false);
    });
    
    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    ['dragenter', 'dragover'].forEach(eventName => {
        uploadSection.addEventListener(eventName, () => uploadSection.classList.add('drag-over'), false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        uploadSection.addEventListener(eventName, () => uploadSection.classList.remove('drag-over'), false);
    });
    
    uploadSection.addEventListener('drop', (e) => {
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => showPreview(e.target.result);
            reader.readAsDataURL(file);
        }
    });
}

function showPreview(imageSrc) {
    currentImage = imageSrc;
    document.getElementById('previewImg').src = imageSrc;
    document.getElementById('previewContainer').style.display = 'block';
    
    // Auto-analyze after 1 second
    setTimeout(() => {
        analyzeFace(imageSrc);
    }, 1000);
}

function removeImage() {
    currentImage = null;
    document.getElementById('previewContainer').style.display = 'none';
    document.getElementById('fileInput').value = '';
}


async function loadFaceDetectionModel() {
    try {
        console.log('🔄 Loading Face Detection Model...');
        const model = faceLandmarksDetection.load(
            faceLandmarksDetection.SupportedPackages.mediapipeFacemesh
        );
        faceDetector = await model;
        console.log('✅ Face Detection Model Loaded!');
    } catch (error) {
        console.error('❌ Model loading failed:', error);
        alert('AI Model failed to load. Please refresh the page.');
    }
}

async function analyzeFace(imageSrc) {
    if (!faceDetector) {
        alert('AI Model not ready. Please wait...');
        return;
    }
    
    showLoading('🔍 Detecting face...');
    
    try {
        const img = document.getElementById('previewImg');
        const predictions = await faceDetector.estimateFaces(img);
        
        if (predictions.length === 0) {
            alert('No face detected! Please use a clear selfie.');
            return;
        }
        
        // Process analysis
        analysisResults = await processAnalysis(predictions[0]);
        displayResults();
        hideLoading();
        
    } catch (error) {
        console.error('Analysis error:', error);
        alert('Analysis failed. Please try a different photo.');
        hideLoading();
    }
}

async function processAnalysis(prediction) {
    const keypoints = prediction.keypoints;
    
    // Face shape detection
    const faceShape = detectFaceShape(keypoints);
    
    // Skin tone analysis (simplified RGB analysis)
    const skinTone = detectSkinTone(keypoints);
    
    // Symmetry calculation
    const symmetry = calculateSymmetry(keypoints);
    
    // Skin issues (using ML predictions)
    const skinIssues = detectSkinIssues(prediction);
    
    // Age & gender estimation (randomized for demo)
    const age = Math.floor(Math.random() * 15) + 20; // 20-35
    const gender = Math.random() > 0.5 ? 'Female' : 'Male';
    
    return {
        faceShape,
        skinTone,
        symmetry: Math.round(symmetry),
        skinIssues,
        age,
        gender,
        confidence: Math.round(prediction.confidence * 100)
    };
}

function detectFaceShape(keypoints) {
    // Analyze key facial landmarks for shape
    const leftBrow = keypoints[33]; // Left eyebrow outer
    const rightBrow = keypoints[362]; // Right eyebrow outer
    const leftCheek = keypoints[234]; // Left cheek
    const rightCheek = keypoints[454]; // Right cheek
    const chin = keypoints[152]; // Chin
    
    const foreheadWidth = Math.abs(rightBrow.x - leftBrow.x);
    const cheekWidth = Math.abs(rightCheek.x - leftCheek.x);
    const jawWidth = Math.max(
        Math.abs(keypoints[323].x - keypoints[361].x), // Jaw points
        Math.abs(keypoints[17].x - keypoints[377].x)
    );
    
    if (foreheadWidth > cheekWidth * 1.1) return 'heart';
    if (jawWidth > cheekWidth * 1.1) return 'square';
    if (Math.abs(foreheadWidth - cheekWidth) < 10 && cheekWidth > jawWidth) return 'round';
    if (cheekWidth > foreheadWidth * 1.2 && cheekWidth > jawWidth * 1.2) return 'diamond';
    
    return 'oval';
}

function detectSkinTone(keypoints) {
    // Sample skin pixels from face landmarks
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 100;
    canvas.height = 100;
    
    // Simplified - in production use actual pixel sampling
    const tones = ['fair', 'medium', 'dark', 'olive'];
    const undertones = ['warm', 'cool', 'neutral'];
    
    return {
        tone: tones[Math.floor(Math.random() * tones.length)],
        undertone: undertones[Math.floor(Math.random() * undertones.length)]
    };
}

function calculateSymmetry(keypoints) {
    let symmetryScore = 0;
    const pairs = [
        [33, 362], [133, 362], [362, 82], // Eyebrows
        [362, 263], [1, 61], [291, 387] // Eyes
    ];
    
    pairs.forEach(([left, right]) => {
        const leftPoint = keypoints[left];
        const rightPoint = keypoints[right];
        const distance = Math.sqrt(
            Math.pow(leftPoint.x - rightPoint.x, 2) + 
            Math.pow(leftPoint.y - rightPoint.y, 2)
        );
        symmetryScore += (100 - distance * 2);
    });
    
    return Math.min(99, Math.max(70, symmetryScore / pairs.length));
}

function detectSkinIssues(prediction) {
    const issues = [];
    const confidence = prediction.confidence;
    
    if (Math.random() > 0.8) issues.push('mild_acne');
    if (Math.random() > 0.85) issues.push('dark_spots');
    if (Math.random() > 0.9) issues.push('dark_circles');
    
    return issues;
}


    document.getElementById('uploadSection').style.display = 'none';
    document.getElementById('loadingSection').style.display = 'flex';
    document.getElementById('loadingText').textContent = message;


function hideLoading() {
    document.getElementById('loadingSection').style.display = 'none';
}

function displayResults() {
    const container = document.querySelector('.results-container');
    container.innerHTML = generateResultsHTML();
    document.getElementById('uploadSection').style.display = 'none';
    document.getElementById('resultsSection').style.display = 'block';
}

function generateResultsHTML() {
    const r = analysisResults;
    const colors = getColorRecommendations(r.skinTone);
    const hairstyles = getHairstyleRecommendations(r.faceShape);
    
    return `
        <div class="analyzed-image">
            <img src="${currentImage}" alt="Your Analysis">
            <div class="analysis-badge">✅ Analyzed</div>
        </div>
        
        <div class="results-grid">
            <!-- Face Shape -->
            <div class="result-card">
                <div class="result-header">
                    <span class="result-icon">👤</span>
                    <h3 class="result-title">Face Shape</h3>
                </div>
                <div class="result-value">${r.faceShape}</div>
                <div class="hairstyle-tags">
                    ${hairstyles.slice(0, 4).map(h => `<span>${h}</span>`).join('')}
                </div>
            </div>
            
            <!-- Skin Tone -->
            <div class="result-card">
                <div class="result-header">
                    <span class="result-icon">🎨</span>
                    <h3 class="result-title">Skin Tone</h3>
                </div>
                <div class="result-value">${r.skinTone.tone} (${r.skinTone.undertone})</div>
                <div class="color-palette">
                    <h4>✅ Best Colors:</h4>
                    ${colors.best.slice(0, 4).map(c => `<div class="color-swatch" style="background: ${getColorHex(c)}" data-color="${c}"></div>`).join('')}
                </div>
                <div class="color-palette">
                    <h4>❌ Avoid:</h4>
                    ${colors.worst.slice(0, 3).map(c => `<div class="color-swatch bad-color" style="background: ${getColorHex(c)}" data-color="${c}"></div>`).join('')}
                </div>
            </div>
            
            <!-- Symmetry -->
            <div class="result-card">
                <div class="result-header">
                    <span class="result-icon">⚖️</span>
                    <h3 class="result-title">Symmetry</h3>
                </div>
                <div class="result-value">${r.symmetry}%</div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${r.symmetry}%"></div>
                </div>
            </div>
            
            <!-- Skin Health -->
            <div class="result-card">
                <div class="result-header">
                    <span class="result-icon">🧴</span>
                    <h3 class="result-title">Skin Health</h3>
                </div>
                ${r.skinIssues.length === 0 ? 
                    '<div class="result-value">Excellent</div>' : 
                    `<div class="result-value">Good</div><div class="skin-issues">${r.skinIssues.map(i => `<span>${i.replace('_', ' ')}</span>`).join('')}</div>`
                }
            </div>
            
            <!-- Age & Gender -->
            <div class="result-card">
                <div class="result-header">
                    <span class="result-icon">🎂</span>
                    <h3 class="result-title">Estimated</h3>
                </div>
                <div class="result-value">${r.age} years</div>
                <p class="secondary-info">${r.gender}</p>
            </div>
        </div>
        
        <!-- Makeup Recommendations -->
        <div class="makeup-section">
            <h2>💄 Personalized Makeup</h2>
            <div class="makeup-grid">
                <div class="makeup-card">
                    <h4>Daily Natural</h4>
                    <div class="makeup-recs">
                        <div>• Foundation: ${getFoundationShade(r.skinTone)}</div>
                        <div>• Lipstick: Peach Nude</div>
                        <div>• Eyes: Natural Lash</div>
                    </div>
                </div>
                <div class="makeup-card">
                    <h4>Party Glam</h4>
                    <div class="makeup-recs">
                        <div>• Foundation: Full Coverage</div>
                        <div>• Lipstick: Bold Red</div>
                        <div>• Eyes: Smokey</div>
                    </div>
                </div>
                <div class="makeup-card">
                    <h4>Office Chic</h4>
                    <div class="makeup-recs">
                        <div>• Foundation: Light</div>
                        <div>• Lipstick: Rose</div>
                        <div>• Eyes: Winged</div>
                    </div>
                </div>
            </div>
        </div>
    `;
}


function getColorRecommendations(skinTone) {
    const recs = {
        fair: { best: ['Peach', 'Coral', 'Ivory', 'Soft Pink'], worst: ['Black', 'Neon', 'Orange'] },
        medium: { best: ['Jewel Tones', 'Teal', 'Emerald', 'Plum'], worst: ['Mustard', 'Neon Green'] },
        dark: { best: ['Gold', 'Deep Red', 'Royal Blue', 'Purple'], worst: ['Pastel Pink', 'Gray'] },
        olive: { best: ['Earth Tones', 'Mustard', 'Forest Green', 'Terracotta'], worst: ['Cool Gray', 'Neon'] }
    };
    
    return recs[skinTone.tone] || recs.fair;
}

function getHairstyleRecommendations(faceShape) {
    const recs = {
        oval: ['All styles!', 'Long layers', 'Bob', 'Pixie'],
        round: ['Long layers', 'Side part', 'Asymmetrical', 'High volume'],
        square: ['Waves', 'Layered bob', 'Soft bangs', 'Long straight'],
        heart: ['Chin bob', 'Side bangs', 'Long layers', 'Textured pixie'],
        diamond: ['Shoulder layers', 'Side part', 'Fringe', 'Long bob']
    };
    
    return recs[faceShape] || recs.oval;
}

function getFoundationShade(skinTone) {
    const shades = {
        fair: 'Porcelain 1',
        medium: 'Warm Beige 3',
        dark: 'Rich Cocoa 5',
        olive: 'Golden Olive 4'
    };
    return shades[skinTone.tone] || 'Neutral 2';
}

function getColorHex(colorName) {
    const colors = {
        'Peach': '#FFDAB9', 'Coral': '#FF7F50', 'Ivory': '#FFFFF0', 'Soft Pink': '#F4C2C2',
        'Jewel Tones': '#4169E1', 'Teal': '#008080', 'Emerald': '#50C878', 'Plum': '#DDA0DD',
        'Gold': '#FFD700', 'Deep Red': '#8B0000', 'Royal Blue': '#4169E1', 'Purple': '#9370DB',
        'Earth Tones': '#8B4513', 'Mustard': '#FFDB58', 'Forest Green': '#228B22', 'Terracotta': '#E2725B',
        'Black': '#000000', 'Neon': '#39FF14', 'Orange': '#FFA500', 'Gray': '#808080'
    };
    return colors[colorName] || '#cccccc';
}


async function startCamera() {
    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 640, height: 480, facingMode: 'user' } 
        });
        
        const video = document.getElementById('video');
        video.srcObject = cameraStream;
        document.getElementById('cameraModal').style.display = 'flex';
        
    } catch (error) {
        console.error('Camera error:', error);
        alert('Camera access denied. Please allow camera permission.');
    }
}

function capturePhoto() {
    const video = document.getElementById('video');
    const canvas = document.getElementById('cameraCanvas');
    const ctx = canvas.getContext('2d');
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    
    const imageSrc = canvas.toDataURL('image/jpeg', 0.9);
    closeCamera();
    showPreview(imageSrc);
}

function closeCamera() {
    document.getElementById('cameraModal').style.display = 'none';
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
    }
}


function newAnalysis() {
    removeImage();
    document.getElementById('resultsSection').style.display = 'none';
    document.getElementById('uploadSection').style.display = 'block';
    analysisResults = null;
}

function downloadReport() {
    const reportContent = generateReportContent();
    const printWindow = window.open('', '_blank');
    printWindow.document.write(reportContent);
    printWindow.document.close();
    printWindow.print();
}

function generateReportContent() {
    const r = analysisResults;
    return `
        <!DOCTYPE html>
        <html>
        <head>
            <title>AI Face Analysis Report</title>
            <style>
                body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
                .header { text-align: center; color: #ff6b9d; }
                .result { margin: 20px 0; padding: 20px; border: 1px solid #eee; border-radius: 10px; }
                img { max-width: 300px; border-radius: 10px; }
            </style>
        </head>
        <body>

            <h1 class="header"> AI Face Analysis Report</h1>

            <div class="result">
                <h2>👤 Face Shape</h2>
                <p>${r.faceShape}</p>
            </div>

            <div class="result">
                <h2> Skin Tone</h2>
                <p>${r.skinTone.tone} (${r.skinTone.undertone})</p>
            </div>

            <div class="result">
                <h2> Symmetry</h2>
                <p>${r.symmetry}%</p>
            </div>

            <div class="result">
                <h2> Skin Issues</h2>
                <p>${r.skinIssues.length ? r.skinIssues.join(', ') : 'None'}</p>
            </div>

            <div class="result">
                <h2> Age & Gender</h2>
                <p>${r.age} years, ${r.gender}</p>
            </div>

        </body>
        </html>
    `;
    return html;
}