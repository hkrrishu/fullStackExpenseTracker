const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} = require("@aws-sdk/client-s3");

const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

const s3 = new S3Client({
  region: process.env.AWS_REGION,
});

// Function 1: Upload CSV file to S3
const uploadToS3 = async (fileName, fileContent) => {
  const uploadCommand = new PutObjectCommand({
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: fileName,
    Body: fileContent,
    ContentType: "text/csv",
  });

  await s3.send(uploadCommand);

  const downloadCommand = new GetObjectCommand({
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: fileName,
  });

  const url = await getSignedUrl(s3, downloadCommand, {
    expiresIn: 60 * 60,
  });

  return {
    key: fileName,
    url: url,
  };
};

// Function 2: Generate download URL for an existing file
const getDownloadUrl = async (fileKey) => {
  const downloadCommand = new GetObjectCommand({
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: fileKey,
  });

  const url = await getSignedUrl(s3, downloadCommand, {
    expiresIn: 60 * 60,
  });

  return url;
};

module.exports = {
  uploadToS3,
  getDownloadUrl,
};
