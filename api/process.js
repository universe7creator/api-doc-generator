module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-License-Key');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { spec, action = 'generate' } = req.body;

    if (!spec) {
      return res.status(400).json({ error: 'OpenAPI spec is required' });
    }

    let parsedSpec;
    try {
      parsedSpec = typeof spec === 'string' ? JSON.parse(spec) : spec;
    } catch (e) {
      return res.status(400).json({ error: 'Invalid JSON format' });
    }

    if (!parsedSpec.openapi && !parsedSpec.swagger) {
      return res.status(400).json({ error: 'Invalid OpenAPI spec: version not found' });
    }

    if (!parsedSpec.paths) {
      return res.status(400).json({ error: 'Invalid OpenAPI spec: paths not found' });
    }

    const documentation = generateDocumentation(parsedSpec);

    res.status(200).json({
      success: true,
      documentation,
      stats: {
        endpoints: countEndpoints(parsedSpec),
        methods: countMethods(parsedSpec),
        version: parsedSpec.openapi || parsedSpec.swagger
      }
    });
  } catch (error) {
    console.error('API Doc Generator Error:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
};

function generateDocumentation(spec) {
  const info = spec.info || {};
  const paths = spec.paths || {};
  const endpoints = [];

  for (const [path, methods] of Object.entries(paths)) {
    for (const [method, details] of Object.entries(methods)) {
      if (typeof details === 'object' && details !== null) {
        endpoints.push({
          path,
          method: method.toUpperCase(),
          summary: details.summary || `${method.toUpperCase()} ${path}`,
          description: details.description || '',
          parameters: details.parameters || [],
          responses: details.responses || {}
        });
      }
    }
  }

  return {
    title: info.title || 'API Documentation',
    version: info.version || '1.0.0',
    description: info.description || '',
    endpoints
  };
}

function countEndpoints(spec) {
  return Object.keys(spec.paths || {}).length;
}

function countMethods(spec) {
  let count = 0;
  const paths = spec.paths || {};
  for (const methods of Object.values(paths)) {
    count += Object.keys(methods).filter(m =>
      ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'].includes(m.toLowerCase())
    ).length;
  }
  return count;
}
