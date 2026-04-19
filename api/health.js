module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json');
  res.status(200).json({
    status: 'healthy',
    service: 'api-doc-generator',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
};
