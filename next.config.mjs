/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: [
      "@aws-sdk/client-bedrock-agent-runtime",
      "@xenova/transformers",
      "onnxruntime-node"
    ],
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals.push({
        "@aws-sdk/client-bedrock-agent-runtime":
          "commonjs @aws-sdk/client-bedrock-agent-runtime",
        // Exclude ONNX runtime binaries from webpack bundling
        "onnxruntime-node": "commonjs onnxruntime-node",
        "@xenova/transformers": "commonjs @xenova/transformers",
      });

      // Ignore .node binary files
      config.module = {
        ...config.module,
        exprContextCritical: false,
      };
    }
    return config;
  },
};

export default nextConfig;
