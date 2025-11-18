const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const usersRepo = require('../repositories/usersRepo');
const { ok } = require('../utils/response');

// @desc      Register user
// @route     POST /api/v1/auth/register
// @access    Public
exports.register = asyncHandler(async (req, res, next) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    return next(new ErrorResponse('نام، ایمیل و رمز عبور الزامی است', 400));
  }
  const existing = await usersRepo.findByEmail(email);
  if (existing) {
    return next(new ErrorResponse('ایمیل قبلاً ثبت شده است', 400));
  }
  // The User model automatically hashes the password in beforeCreate hook
  const user = await usersRepo.create({ name, email, passwordHash: password, role });
  sendTokenResponse(user, 200, res);
});

// @desc      Login user
// @route     POST /api/v1/auth/login
// @access    Public
exports.login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return next(new ErrorResponse('لطفاً ایمیل و رمز عبور را وارد کنید', 400));
  }
  const user = await usersRepo.findByEmail(email);
  if (!user) {
    return next(new ErrorResponse('اطلاعات ورود نادرست است', 401));
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return next(new ErrorResponse('اطلاعات ورود نادرست است', 401));
  }
  sendTokenResponse(user, 200, res);
});

// Get token from model, create cookie and send response
const sendTokenResponse = (user, statusCode, res) => {
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
  const options = {
    expires: new Date(
      Date.now() + process.env.JWT_COOKIE_EXPIRE * 24 * 60 * 60 * 1000
    ),
    httpOnly: true,
  };
  if (process.env.NODE_ENV === 'production') {
    options.secure = true;
  }
  res.status(statusCode).cookie('token', token, options).json({ success: true, token });
};

// @desc      Get current logged in user
// @route     POST /api/v1/auth/me
// @access    Private
exports.getMe = asyncHandler(async (req, res, next) => {
  const user = await usersRepo.findById(req.user.id);
  if (!user) {
    return next(new ErrorResponse('کاربر یافت نشد', 404));
  }
  const { password, ...safeUser } = user;
  return ok(res, safeUser);
});

// @desc      Update current user profile
// @route     PUT /api/v1/auth/me
// @access    Private
exports.updateMe = asyncHandler(async (req, res, next) => {
  const { name, email, phone, address, avatarUrl, currentPassword, newPassword } = req.body;
  const me = await usersRepo.findById(req.user.id);
  if (!me) {
    return next(new ErrorResponse('کاربر یافت نشد', 404));
  }
  if (newPassword && (!currentPassword || !(await require('bcryptjs').compare(currentPassword, me.password)))) {
    return next(new ErrorResponse('رمز فعلی نادرست است', 400));
  }
  const payload = {};
  if (name && String(name).trim()) payload.name = String(name).trim();
  if (email && String(email).trim()) payload.email = String(email).trim();
  if (phone && String(phone).trim()) payload.phone = String(phone).trim();
  if (address && String(address).trim()) payload.address = String(address).trim();
  if (avatarUrl && String(avatarUrl).trim()) payload.avatarUrl = String(avatarUrl).trim();
  if (newPassword && String(newPassword).trim()) payload.password = String(newPassword).trim();
  const updated = await usersRepo.updateById(req.user.id, payload);
  const { password, ...safeUser } = updated || {};
  return ok(res, safeUser);
});
