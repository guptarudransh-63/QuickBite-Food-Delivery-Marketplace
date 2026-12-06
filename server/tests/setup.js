if (!process.env.MONGOMS_SYSTEM_BINARY && process.platform === 'darwin') {
  process.env.MONGOMS_SYSTEM_BINARY = '/opt/homebrew/bin/mongod';
}
