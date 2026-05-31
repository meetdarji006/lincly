module.exports = {
  apps: [
    {
      name: "lincly-api",
      cwd: __dirname,
      script: "./src/index.js",
      instances: "max", // Scale across all available CPU cores
      exec_mode: "cluster",
      kill_timeout: 10000, // Safety window for Sentry flush (2s) and database pool terminations
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "development"
      },
      env_production: {
        NODE_ENV: "production"
      },
      log_date_format: "YYYY-MM-DD HH:mm Z",
      error_file: "logs/err.log",
      out_file: "logs/out.log",
      merge_logs: true,
      time: true
    }
  ]
};
