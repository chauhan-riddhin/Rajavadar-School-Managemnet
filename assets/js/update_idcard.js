const fs = require('fs');
const filepath = 'c:\\Users\\chauh\\Downloads\\rajavadar_school_structure\\assets\\js\\idcard.js';
let content = fs.readFileSync(filepath, 'utf8');

const newPrintIdCard = `
    printIDCard: (studentData) => {
        const printWindow = window.open('', '_blank');
        const defaultPhotoUrl = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23667eea"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
        const photoUrl = studentData.photoUrl && studentData.photoUrl.startsWith('data:image') ? studentData.photoUrl : defaultPhotoUrl;

        printWindow.document.write(\`
            <html>
                <head>
                    <title>ID Card - \${studentData.name}</title>
                    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
                    <style>
                        @page { margin: 0; size: 85.6mm 54mm landscape; }
                        body {
                            display: flex;
                            justify-content: center;
                            align-items: center;
                            min-height: 100vh;
                            margin: 0;
                            background: #e2e8f0;
                            font-family: 'Inter', sans-serif;
                            -webkit-print-color-adjust: exact !important;
                            print-color-adjust: exact !important;
                        }
                        .id-card-wrapper {
                            padding: 20px;
                        }
                        .id-card {
                            width: 85.6mm;
                            height: 54mm;
                            background-color: #ffffff;
                            background-image: url('../assets/images/id_bg.png');
                            background-size: cover;
                            background-position: center;
                            border-radius: 2mm;
                            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
                            position: relative;
                            overflow: hidden;
                            box-sizing: border-box;
                        }
                        
                        /* In case user hasn't uploaded id_bg.png, provide fallback CSS for the waves */
                        .fallback-wave {
                            display: none; /* Will be shown if image fails to load via JS, or just use CSS by default */
                            position: absolute;
                            bottom: -15mm;
                            right: -5mm;
                            width: 60mm;
                            height: 25mm;
                            background: rgb(23,101,179);
                            background: linear-gradient(180deg, rgba(82,159,235,1) 0%, rgba(26,88,143,1) 100%);
                            border-radius: 100% 0 0 0 / 100% 0 0 0;
                            z-index: 1;
                        }

                        /* Top Left Line / Right Line */
                        .top-left-line {
                            position: absolute;
                            top: 4.5mm;
                            left: 0;
                            height: 2mm;
                            width: 1.5mm;
                            background: #1e3a8a;
                            z-index: 2;
                        }
                        .top-right-line {
                            position: absolute;
                            top: 4mm;
                            right: 0;
                            height: 3mm;
                            width: 6mm;
                            background: #1e3a8a;
                            z-index: 2;
                        }

                        /* Header Elements */
                        .header {
                            position: relative;
                            width: 100%;
                            height: 12mm;
                            display: flex;
                            align-items: center;
                            padding-left: 3.5mm;
                            z-index: 2;
                        }

                        /* School Logo Circle */
                        .school-logo-outer {
                            width: 8.5mm;
                            height: 8.5mm;
                            background: #e2e8f0;
                            border-radius: 50%;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            border: 0.5px solid #cbd5e1;
                            box-shadow: 0 1px 3px rgba(0,0,0,0.2);
                        }
                        .school-logo-inner {
                            width: 7mm;
                            height: 7mm;
                            background: #7f1d1d; /* Dark red */
                            border-radius: 50%;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                        }
                        .school-logo-inner svg {
                            width: 4.5mm;
                            height: 4.5mm;
                            fill: white;
                        }

                        .school-name {
                            margin-left: 2mm;
                            font-size: 13px;
                            font-weight: 800; /* Extra bold */
                            color: #111827;
                            font-family: 'Arial Narrow', 'Inter', sans-serif;
                            letter-spacing: -0.2px;
                        }

                        /* ID Badge Title Pill */
                        .badge-title-container {
                            position: absolute;
                            top: 10.5mm;
                            left: 55%;
                            transform: translateX(-50%);
                            z-index: 3;
                        }
                        .badge-title {
                            background: #1e3a8a;
                            color: white;
                            padding: 1.5mm 4.5mm;
                            border-radius: 3mm;
                            font-size: 8px;
                            font-weight: 700;
                            letter-spacing: 0.2px;
                            text-transform: uppercase;
                        }

                        /* Main Content Area */
                        .content-area {
                            display: flex;
                            margin-top: 3.5mm;
                            padding: 0 4mm;
                            height: 36mm;
                            z-index: 2;
                            position: relative;
                        }

                        /* Left Column (Photo & Barcode) */
                        .left-col {
                            width: 25mm;
                            display: flex;
                            flex-direction: column;
                            align-items: center;
                            justify-content: flex-start;
                        }

                        .photo-wrapper {
                            width: 20mm;
                            height: 20mm;
                            border-radius: 50%;
                            background: white;
                            box-shadow: 0 0 0 1px #cbd5e1, 0 1.5mm 2.5mm rgba(0,0,0,0.3);
                            border: 1.25mm solid #0f172a; /* Dark border */
                            overflow: hidden;
                            margin-bottom: 2mm;
                            position: relative;
                            box-sizing: border-box;
                        }
                        .photo-wrapper img {
                            width: 100%;
                            height: 100%;
                            object-fit: cover;
                            background-color: white; 
                        }

                        .barcode-container {
                            display: flex;
                            flex-direction: column;
                            align-items: center;
                            width: 100%;
                            margin-top: 0mm;
                        }
                        .barcode-container svg {
                            width: 22mm !important;
                            height: 6mm !important;
                            margin: 0;
                            padding: 0;
                        }
                        .id-number {
                            font-size: 6px;
                            font-weight: 500;
                            color: #000;
                            margin-top: 0.5mm;
                            font-family: 'Inter', monospace;
                        }

                        /* Right Column (Details) */
                        .right-col {
                            flex: 1;
                            padding-left: 2mm;
                            padding-top: 5mm;
                            margin-left: 3mm;
                        }

                        .details-table {
                            width: 100%;
                            border-collapse: collapse;
                        }
                        .details-table td {
                            padding: 1.3mm 0;
                            font-size: 9px;
                            color: #000;
                            vertical-align: top;
                            font-weight: 700;
                        }
                        .col-label {
                            width: 18mm;
                        }
                        .col-colon {
                            width: 2.5mm;
                            text-align: center;
                            padding-right: 1.5mm !important;
                        }
                        .col-value {
                            font-weight: 600; 
                        }
                        
                        /* Print optimizations */
                        @media print {
                            body { background: white; }
                            .id-card-wrapper { padding: 0; }
                            .id-card { box-shadow: none; border: 0.5px solid #cbd5e1; }
                        }
                    </style>
                </head>
                <body>
                    <div class="id-card-wrapper">
                        <div class="id-card" id="cardRoot">
                            <div class="fallback-wave" id="fallbackWave"></div>
                            
                            <!-- Header lines -->
                            <div class="top-left-line"></div>
                            <div class="top-right-line"></div>
                            
                            <!-- Header -->
                            <div class="header">
                                <div class="school-logo-outer">
                                    <div class="school-logo-inner">
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/></svg>
                                    </div>
                                </div>
                                <div class="school-name">RAJAVADAR PRIMARY SCHOOL</div>
                            </div>
                            
                            <!-- Title Badge -->
                            <div class="badge-title-container">
                                <div class="badge-title">STUDENT ID CARD</div>
                            </div>
                            
                            <!-- Content Box -->
                            <div class="content-area">
                                <!-- Left Column -->
                                <div class="left-col">
                                    <div class="photo-wrapper">
                                        <img src="\${photoUrl}" />
                                    </div>
                                    <div class="barcode-container">
                                        <svg id="barcode"></svg>
                                        <div class="id-number">ID: \${studentData.studentId}</div>
                                    </div>
                                </div>
                                
                                <!-- Right Column -->
                                <div class="right-col">
                                    <table class="details-table">
                                        <tr>
                                            <td class="col-label">Name</td>
                                            <td class="col-colon">:</td>
                                            <td class="col-value">\${studentData.name}</td>
                                        </tr>
                                        <tr>
                                            <td class="col-label">D.O.B</td>
                                            <td class="col-colon">:</td>
                                            <td class="col-value">\${studentData.dob ? new Date(studentData.dob).toLocaleDateString() : '14/07/2012'}</td>
                                        </tr>
                                        <tr>
                                            <td class="col-label">Mobile No.</td>
                                            <td class="col-colon">:</td>
                                            <td class="col-value">\${studentData.phone || '-'}</td>
                                        </tr>
                                        <tr>
                                            <td class="col-label">Address</td>
                                            <td class="col-colon">:</td>
                                            <td class="col-value">\${studentData.address || '-'}</td>
                                        </tr>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.0/dist/JsBarcode.all.min.js"></script>
                    <script>
                        // Check if background image loaded, if not, show fallback CSS
                        setTimeout(() => {
                            const bgEl = document.getElementById('cardRoot');
                            const computedStyle = window.getComputedStyle(bgEl);
                            // It's tricky to know if a background-image 404'd purely from CSS without an IMG tag
                            // A simple heuristic: we'll just show the fallback waves if the user hasn't created the image
                            // Since we can't easily detect 404 on background image, we'll try to load it in an Image object
                            const imgTest = new Image();
                            imgTest.onerror = function() {
                                document.getElementById('fallbackWave').style.display = 'block';
                                bgEl.style.backgroundImage = 'radial-gradient(#e5e7eb 1px, transparent 1px)';
                                bgEl.style.backgroundSize = '4px 4px';
                            };
                            imgTest.src = '../assets/images/id_bg.png';
                            
                            try {
                                JsBarcode("#barcode", "\${studentData.studentId}", {
                                    format: "CODE128",
                                    displayValue: false,
                                    margin: 0,
                                    background: "transparent",
                                    lineColor: "#000"
                                });
                            } catch(e) { console.error('Barcode Gen failed', e); }
                            
                            // Wait for font and images before printing
                            setTimeout(() => {
                                window.print();
                            }, 500);
                        }, 100);
                    </script>
                </body>
            </html>
        \`);
        printWindow.document.close();
    }
};
`;

content = content.replace(/    printIDCard: \(studentData\) => \{[\s\S]*\}\n\};/, newPrintIdCard);
fs.writeFileSync(filepath, content);
console.log("Updated idcard.js");
