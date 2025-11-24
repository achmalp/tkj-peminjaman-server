const upload = require('../config/multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const supabase = require('../config/supabase');

// Upload single image (multer memory storage)
exports.uploadImage = upload.single('image');

// After upload, send the file buffer to Supabase Storage and return public URL
exports.handleUpload = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
    }

    const bucket = process.env.SUPABASE_BUCKET || 'items';

    // Build a safe filename and path
    const ext = path.extname(req.file.originalname) || '';
    const filename = `${Date.now()}-${uuidv4()}${ext}`;
    const filePath = `uploads/${filename}`;

    // Upload buffer to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (uploadError) {
      console.error('Supabase upload error:', uploadError);
      return res.status(500).json({ success: false, message: 'Error uploading to storage', error: uploadError.message || uploadError });
    }

    // Try to get a public URL (may be inaccessible if bucket is private)
    const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(filePath);
    const publicUrl = publicData && publicData.publicUrl ? publicData.publicUrl : null;

    // Create a signed URL so private buckets can be accessed temporarily
    const expiresIn = parseInt(process.env.SUPABASE_SIGNED_URL_EXP || '3600', 10); // seconds
    let signedUrl = null;
    try {
      const { data: signedData, error: signedError } = await supabase.storage
        .from(bucket)
        .createSignedUrl(filePath, expiresIn);

      if (signedError) {
        console.warn('Could not create signed URL:', signedError);
      } else if (signedData && signedData.signedUrl) {
        signedUrl = signedData.signedUrl;
      }
    } catch (err) {
      console.warn('createSignedUrl exception:', err && err.message ? err.message : err);
    }

    res.json({
      success: true,
      data: {
        url: publicUrl || signedUrl || `/uploads/${filename}`,
        publicUrl: publicUrl || null,
        signedUrl: signedUrl || null,
        filename: filename,
        originalname: req.file.originalname,
        size: req.file.size,
        storagePath: filePath,
        uploadInfo: uploadData || null,
      },
    });
  } catch (error) {
    console.error('Error handling upload:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading file',
      error: error.message,
    });
  }
};

