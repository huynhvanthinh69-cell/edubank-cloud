const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

initializeApp();
const db = getFirestore();

async function requireAdmin(request) {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Vui lòng đăng nhập.');
  const snap = await db.collection('admins').doc(request.auth.uid).get();
  if (!snap.exists || snap.data().role !== 'admin') {
    throw new HttpsError('permission-denied', 'Chỉ Admin mới được quản lý tài khoản.');
  }
}

function validateProfile(profile) {
  if (!profile || typeof profile !== 'object') throw new HttpsError('invalid-argument', 'Thiếu hồ sơ tài khoản.');
  const username = String(profile.username || '').trim().toLowerCase();
  const fullName = String(profile.fullName || '').trim();
  const role = String(profile.role || 'student');
  const className = String(profile.className || '').trim();
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw new HttpsError('invalid-argument', 'Tên đăng nhập phải dài 3–30 ký tự, chỉ gồm chữ thường, số, dấu chấm, gạch dưới hoặc gạch ngang.');
  if (!fullName) throw new HttpsError('invalid-argument', 'Vui lòng nhập họ tên.');
  if (!['student', 'teacher'].includes(role)) throw new HttpsError('invalid-argument', 'Vai trò không hợp lệ.');
  return { username, fullName, role, className };
}

exports.adminCreateUser = onCall({ region: 'asia-southeast1' }, async (request) => {
  await requireAdmin(request);
  const profile = validateProfile(request.data && request.data.profile);
  const password = String((request.data && request.data.password) || '');
  if (password.length < 6) throw new HttpsError('invalid-argument', 'Mật khẩu phải có ít nhất 6 ký tự.');
  const email = `${profile.username}@edubank.local`;
  const usernameRef = db.collection('usernames').doc(profile.username);
  const existing = await usernameRef.get();
  if (existing.exists) throw new HttpsError('already-exists', 'Tên đăng nhập đã tồn tại.');

  let userRecord;
  try {
    userRecord = await getAuth().createUser({ email, password, displayName: profile.fullName, disabled: false });
    const batch = db.batch();
    const now = FieldValue.serverTimestamp();
    batch.set(db.collection('users').doc(userRecord.uid), { ...profile, active: true, createdAt: now, updatedAt: now });
    batch.create(usernameRef, { uid: userRecord.uid });
    await batch.commit();
    return { id: userRecord.uid, ...profile, active: true };
  } catch (error) {
    if (userRecord) await getAuth().deleteUser(userRecord.uid).catch(() => {});
    if (error instanceof HttpsError) throw error;
    if (error.code === 'auth/email-already-exists') throw new HttpsError('already-exists', 'Tên đăng nhập đã tồn tại trong Firebase Authentication.');
    throw new HttpsError('internal', error.message || 'Không thể tạo tài khoản.');
  }
});

exports.adminSetUserActive = onCall({ region: 'asia-southeast1' }, async (request) => {
  await requireAdmin(request);
  const userId = String((request.data && request.data.userId) || '');
  const active = request.data && request.data.active;
  if (!userId || typeof active !== 'boolean') throw new HttpsError('invalid-argument', 'Dữ liệu khóa/mở tài khoản không hợp lệ.');
  const ref = db.collection('users').doc(userId);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError('not-found', 'Không tìm thấy tài khoản.');
  await getAuth().updateUser(userId, { disabled: !active });
  await ref.update({ active, updatedAt: FieldValue.serverTimestamp() });
  return { ok: true, userId, active };
});

exports.adminDeleteUser = onCall({ region: 'asia-southeast1' }, async (request) => {
  await requireAdmin(request);
  const userId = String((request.data && request.data.userId) || '');
  if (!userId) throw new HttpsError('invalid-argument', 'Thiếu mã tài khoản.');
  if ((await db.collection('admins').doc(userId).get()).exists) {
    throw new HttpsError('failed-precondition', 'Không thể xóa tài khoản Admin.');
  }
  const ref = db.collection('users').doc(userId);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError('not-found', 'Không tìm thấy tài khoản.');
  const username = snap.data().username;
  await getAuth().deleteUser(userId);
  const batch = db.batch();
  batch.delete(ref);
  if (username) batch.delete(db.collection('usernames').doc(username));
  await batch.commit();
  return { ok: true, userId };
});
