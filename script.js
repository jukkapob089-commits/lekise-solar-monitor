const serviceUuid = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const characteristicUuid = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';

// UI Elements
const connectBtn = document.getElementById('connectBtn');
const btText = document.getElementById('bt-text');
const overlayWarning = document.getElementById('overlay-warning');
const dashboard = document.getElementById('dashboard');
const connectedDeviceName = document.getElementById('connectedDeviceName'); // ตัวแปรสำหรับแสดงชื่ออุปกรณ์

// Scan Modal Elements
const scanModal = document.getElementById('scanModal');
const scanBox = document.getElementById('scanBox');
const scanTitle = document.getElementById('scanTitle');
const scanSubtitle = document.getElementById('scanSubtitle');
const btSvg = document.getElementById('btSvg');

// Disconnect Modal Elements
const disconnectModal = document.getElementById('disconnectModal');
const cancelDisconnectBtn = document.getElementById('cancelDisconnectBtn');
const confirmDisconnectBtn = document.getElementById('confirmDisconnectBtn');

// ตัวแปรเก็บสถานะอุปกรณ์ Bluetooth ปัจจุบัน
let bluetoothDevice = null;
let isConnected = false;

// ฟังก์ชันรีเซ็ต Modal
function resetModalUI() {
    scanBox.classList.remove('success');
    scanTitle.innerText = "ค้นหาสัญญาณ";
    scanSubtitle.innerText = "กรุณาเลือกอุปกรณ์ที่ต้องการเชื่อมต่อ หากไม่เจอโปรดกดเชื่อมต่ออีกครั้ง";
    btSvg.innerHTML = '<polyline points="6.5 6.5 17.5 17.5 12 23 12 1 17.5 6.5 6.5 17.5"></polyline>';
}

// ฟังก์ชันตัดการเชื่อมต่อ
function disconnectDevice() {
    if (bluetoothDevice && bluetoothDevice.gatt.connected) {
        bluetoothDevice.gatt.disconnect();
    }
}

// ---- จัดการปุ่มในหน้าต่าง Disconnect Modal ----
cancelDisconnectBtn.addEventListener('click', () => {
    disconnectModal.classList.remove('active'); // ปิดหน้าต่างถ้ากดยกเลิก
});

confirmDisconnectBtn.addEventListener('click', () => {
    disconnectModal.classList.remove('active'); // ปิดหน้าต่าง
    disconnectDevice(); // สั่งตัดบลูทูธ
});
// -------------------------------------------------

connectBtn.addEventListener('click', async () => {
    
    // --- ถ้าระบบเชื่อมต่ออยู่แล้ว ให้โชว์หน้าต่าง Modal ถามยืนยัน ---
    if (isConnected) {
        disconnectModal.classList.add('active'); // เรียก Pop-up ดีไซน์ใหม่ขึ้นมา
        return; 
    }

    // --- ถ้ายินยังไม่ได้เชื่อมต่อ ให้เริ่มค้นหาสัญญาณ ---
    resetModalUI();
    scanModal.classList.add('active');
    btText.innerText = "กำลังสแกน...";

    try {
        bluetoothDevice = await navigator.bluetooth.requestDevice({
            acceptAllDevices: true, 
            optionalServices: [serviceUuid] 
        });

        scanTitle.innerText = "กำลังเข้าสู่ระบบ...";
        scanSubtitle.innerText = "กำลังเชื่อมต่อกับ " + bluetoothDevice.name;

        const server = await bluetoothDevice.gatt.connect();
        
        // --- เปลี่ยน UI เป็นสถานะออนไลน์ ---
        isConnected = true;
        scanBox.classList.add('success');
        scanTitle.innerText = "เชื่อมต่อสำเร็จ!";
        scanSubtitle.innerText = `เชื่อมต่อกับ ${bluetoothDevice.name} แล้ว`;
        btSvg.innerHTML = '<polyline points="20 6 9 17 4 12"></polyline>';
        
        connectBtn.classList.add('bt-connected');
        btText.innerText = "ตัดการเชื่อมต่อ"; 
        
        // นำชื่ออุปกรณ์ไปแสดงที่แถบด้านบนของ Dashboard
        connectedDeviceName.innerText = bluetoothDevice.name || "อุปกรณ์ที่ไม่รู้จัก";

        setTimeout(() => {
            scanModal.classList.remove('active');
            overlayWarning.style.opacity = '0'; 
            setTimeout(() => {
                overlayWarning.style.display = 'none';
                dashboard.classList.add('active'); 
            }, 500);
        }, 1200);
        
        // เริ่มรับข้อมูล
        const service = await server.getPrimaryService(serviceUuid);
        const characteristic = await service.getCharacteristic(characteristicUuid);
        await characteristic.startNotifications();
        
        characteristic.addEventListener('characteristicvaluechanged', (event) => {
            const textValue = new TextDecoder().decode(event.target.value);
            const parts = textValue.split(',');
            
            parts.forEach(part => {
                const cleanPart = part.trim();
                if(cleanPart.startsWith('V:')) {
                    document.getElementById('val-v').innerHTML = cleanPart.replace('V:', '') + '<span class="unit">V</span>';
                }
                else if(cleanPart.startsWith('A:')) {
                    document.getElementById('val-a').innerHTML = cleanPart.replace('A:', '') + '<span class="unit">A</span>';
                }
                else if(cleanPart.startsWith('W:')) {
                    document.getElementById('val-w').innerHTML = cleanPart.replace('W:', '') + '<span class="unit">W</span>';
                }
                else if(cleanPart.startsWith('T:')) {
                    document.getElementById('val-t').innerHTML = cleanPart.replace('T:', '') + '<span class="unit">°C</span>';
                }
            });
        });

        // กรณีหลุดการเชื่อมต่อ หรือผู้ใช้กด Disconnect เอง
        bluetoothDevice.addEventListener('gattserverdisconnected', () => {
            isConnected = false;
            connectBtn.classList.remove('bt-connected');
            btText.innerText = "เชื่อมต่อ";
            dashboard.classList.remove('active');
            overlayWarning.style.display = 'flex';
            setTimeout(() => overlayWarning.style.opacity = '1', 50);
            
            // รีเซ็ตค่าหน้าปัดและชื่ออุปกรณ์
            document.getElementById('val-v').innerHTML = '0.00<span class="unit">V</span>';
            document.getElementById('val-a').innerHTML = '0.00<span class="unit">A</span>';
            document.getElementById('val-w').innerHTML = '0.00<span class="unit">W</span>';
            document.getElementById('val-t').innerHTML = '0.0<span class="unit">°C</span>';
            connectedDeviceName.innerText = '-';
        });

    } catch (error) {
        console.error(error);
        scanModal.classList.remove('active');
        connectBtn.classList.remove('bt-connected');
        btText.innerText = "เชื่อมต่อ";
        
        if (error.name !== 'NotFoundError') {
            alert("ระบบขัดข้อง: โปรดตรวจสอบการเปิด Bluetooth");
        }
    }
});