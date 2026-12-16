const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static(UPLOAD_DIR));

const DATA_FILE = path.join(__dirname, 'data.json');

if (!fs.existsSync(DATA_FILE)) {
    const initialData = {
        appName: "My Android App",
        version: "1.0.0",
        iconUrl: "https://cdn-icons-png.flaticon.com/512/226/226770.png",
        apkUrl: "",
        youtubeUrl: "https://youtube.com/@MRRAJAAPP",
        instagramUrl: "https://instagram.com/"
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const cleanName = file.originalname.replace(/\s+/g, '_');
        cb(null, Date.now() + '-' + cleanName);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 350 * 1024 * 1024 }
});

app.get('/api/version', (req, res) => {
    const data = JSON.parse(fs.readFileSync(DATA_FILE));
    res.json({
        status: "success",
        appName: data.appName,
        version: data.version,
        downloadUrl: data.apkUrl,
        iconUrl: data.iconUrl,
        youtubeUrl: data.youtubeUrl,
        instagramUrl: data.instagramUrl
    });
});

app.post('/api/update', (req, res) => {
    const uploadFields = upload.fields([{ name: 'apkFile' }, { name: 'iconFile' }]);
    uploadFields(req, res, (err) => {
        if (err) {
            return res.status(400).json({ status: "error", message: "फाइल अपलोड एरर: " + err.message });
        }

        const { password, appName, version, youtubeUrl, instagramUrl, directApkLink } = req.body;

        if (password !== '8409821498') {
            return res.status(401).json({ status: "error", message: "गलत पासवर्ड!" });
        }

        const currentData = JSON.parse(fs.readFileSync(DATA_FILE));

        if (appName) currentData.appName = appName;
        if (version) currentData.version = version;
        if (youtubeUrl !== undefined) currentData.youtubeUrl = youtubeUrl;
        if (instagramUrl !== undefined) currentData.instagramUrl = instagramUrl;

        if (req.files && req.files['apkFile']) {
            currentData.apkUrl = '/uploads/' + req.files['apkFile'][0].filename;
        } else if (directApkLink) {
            currentData.apkUrl = directApkLink;
        }

        if (req.files && req.files['iconFile']) {
            currentData.iconUrl = '/uploads/' + req.files['iconFile'][0].filename;
        }

        fs.writeFileSync(DATA_FILE, JSON.stringify(currentData, null, 2));
        res.json({ status: "success", message: "डेटा सफलतापूर्वक अपडेट हो गया!", data: currentData });
    });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
