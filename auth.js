const crypto = require('crypto');

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${hash}`;
}

function checkPassword(password, stored) {
    const [salt, hash] = stored.split(':');
    const savedHash = Buffer.from(hash, 'hex');
    const testHash = crypto.scryptSync(password, salt, 64);
    return crypto.timingSafeEqual(savedHash, testHash);
}

module.exports = { hashPassword, checkPassword };
