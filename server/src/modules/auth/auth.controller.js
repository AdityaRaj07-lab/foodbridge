import authService from './auth.service.js';
import { getRefreshCookieOptions, REFRESH_COOKIE_NAME } from '../../utils/token.js';

export class AuthController {
  async register(req, res, next) {
    try {
      const result = await authService.register(req.body);
      res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
      res.status(201).json({
        data: {
          user: result.user,
          organisation: result.organisation,
          accessToken: result.accessToken,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async login(req, res, next) {
    try {
      const result = await authService.login(req.body);
      res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
      res.status(200).json({
        data: {
          user: result.user,
          organisation: result.organisation,
          accessToken: result.accessToken,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async refresh(req, res, next) {
    try {
      const token = req.cookies[REFRESH_COOKIE_NAME];
      const result = await authService.refresh(token);
      res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
      res.status(200).json({
        data: {
          user: result.user,
          organisation: result.organisation,
          accessToken: result.accessToken,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async logout(req, res, next) {
    try {
      const { maxAge, ...clearCookieOptions } = getRefreshCookieOptions();
      res.clearCookie(REFRESH_COOKIE_NAME, clearCookieOptions);
      res.status(200).json({
        data: { message: 'Successfully logged out' },
      });
    } catch (err) {
      next(err);
    }
  }

  async me(req, res, next) {
    try {
      const result = await authService.getMe(req.user.id);
      res.status(200).json({
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();
export default authController;
