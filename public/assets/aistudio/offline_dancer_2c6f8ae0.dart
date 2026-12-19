// lib/offline_dancer.dart
//
// 3D-style cartoon "offline dancer" for Flutter (Android / iOS).
// - Drawn with CustomPainter: no images, no extra packages for the animation.
// - One AnimationController, so it stays light on low-end phones.
// - Only package needed: connectivity_plus (for detecting the connection).
//
// Contents:
//   1. OfflineDancer      the animated character (use it anywhere)
//   2. OfflineScreen      full screen: character + text + Try again button
//   3. ConnectivityGate   wraps your whole app and shows the screen when offline

import 'dart:async';
import 'dart:io';
import 'dart:math' as math;

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/material.dart';

// ---------------------------------------------------------------------------
// 1. THE CHARACTER
// ---------------------------------------------------------------------------

class OfflineDancer extends StatefulWidget {
  const OfflineDancer({super.key, this.online = false});

  /// false = Wi-Fi flickering and crossed out. true = green, sparkles, big smile.
  final bool online;

  @override
  State<OfflineDancer> createState() => _OfflineDancerState();
}

class _OfflineDancerState extends State<OfflineDancer>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 2400),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Respect the phone's "remove animations" accessibility setting.
    final reduce = MediaQuery.maybeOf(context)?.disableAnimations ?? false;
    if (reduce) {
      _c.stop();
    } else if (!_c.isAnimating) {
      _c.repeat();
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: widget.online
          ? 'A cartoon character celebrating because the connection is back'
          : 'A cartoon character dancing while the Wi-Fi signal flickers',
      child: RepaintBoundary(
        child: AspectRatio(
          aspectRatio: 400 / 420,
          child: CustomPaint(
            painter: _DancerPainter(anim: _c, online: widget.online),
          ),
        ),
      ),
    );
  }
}

class _DancerPainter extends CustomPainter {
  _DancerPainter({required this.anim, required this.online})
      : super(repaint: anim);

  final Animation<double> anim;
  final bool online;

  static const _w = 400.0;
  static const _h = 420.0;

  static const _orange = Color(0xFFFF8A3D);
  static const _orangeDark = Color(0xFFE2501F);
  static const _wifiOff = Color(0xFF7D74B8);
  static const _wifiOn = Color(0xFF3EF0C4);

  double _lerp(double a, double b, double t) => a + (b - a) * t;
  double _rad(double deg) => deg * math.pi / 180;

  void _oval(Canvas c, double cx, double cy, double rx, double ry, Paint p) =>
      c.drawOval(Rect.fromCenter(center: Offset(cx, cy), width: rx * 2, height: ry * 2), p);

  Paint _radial(Rect r, double cx, double cy, double rad, List<Color> colors,
      [List<double>? stops]) {
    return Paint()
      ..shader = RadialGradient(
        center: Alignment(cx * 2 - 1, cy * 2 - 1),
        radius: rad,
        colors: colors,
        stops: stops,
      ).createShader(r);
  }

  void _rotAbout(Canvas c, Offset p, double rad, VoidCallback draw) {
    c.save();
    c.translate(p.dx, p.dy);
    c.rotate(rad);
    c.translate(-p.dx, -p.dy);
    draw();
    c.restore();
  }

  @override
  void paint(Canvas canvas, Size size) {
    final k = math.min(size.width / _w, size.height / _h);
    canvas.save();
    canvas.translate((size.width - _w * k) / 2, (size.height - _h * k) / 2);
    canvas.scale(k);

    final t = anim.value; // 0..1 every 2.4 s
    final swing = math.sin(t * math.pi * 2 * 4); // -1..1, 4 beats per cycle
    final lift = (swing + 1) / 2; // 0..1

    _shadow(canvas, lift);
    _wifi(canvas, t);
    if (online) _sparkles(canvas, t);
    _notes(canvas, t);
    _hero(canvas, t, swing, lift);

    canvas.restore();
  }

  // ---- floor shadow -------------------------------------------------------
  void _shadow(Canvas c, double lift) {
    final alpha = _lerp(0.5, 0.28, lift);
    final p = Paint()..color = Colors.black.withAlpha((alpha * 255).round());
    _oval(c, 200, 392, 95 * _lerp(1.05, 0.8, lift), 14, p);
  }

  // ---- wifi signal --------------------------------------------------------
  void _wifi(Canvas c, double t) {
    const center = Offset(200, 164);
    const radii = [139.0, 93.0, 47.0];
    final col = online ? _wifiOn : _wifiOff;

    for (var i = 0; i < 3; i++) {
      var opacity = 1.0;
      if (!online) {
        final p = (t * 1.5 + i * 0.15) % 1.0;
        if (p > 0.4 && p < 0.7) opacity = 0.15;
      }
      final stroke = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 12
        ..strokeCap = StrokeCap.round
        ..color = col.withAlpha((opacity * 255).round());
      final rect = Rect.fromCircle(center: center, radius: radii[i]);
      if (online) {
        final glow = Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 14
          ..strokeCap = StrokeCap.round
          ..color = col.withAlpha(160)
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 8);
        c.drawArc(rect, -math.pi / 2 - _rad(50), _rad(100), false, glow);
      }
      c.drawArc(rect, -math.pi / 2 - _rad(50), _rad(100), false, stroke);
    }

    c.drawCircle(center, 11, Paint()..color = col);

    if (!online) {
      final slash = Paint()
        ..color = const Color(0xFFFF5D73)
        ..strokeWidth = 12
        ..strokeCap = StrokeCap.round;
      c.drawLine(const Offset(110, 34), const Offset(290, 174), slash);
    }
  }

  // ---- sparkles (online only) ---------------------------------------------
  void _sparkles(Canvas c, double t) {
    const centre = Offset(200, 215);
    c.save();
    c.translate(centre.dx, centre.dy);
    c.rotate(t * math.pi * 2);
    c.translate(-centre.dx, -centre.dy);
    final p = Paint()..color = const Color(0xFFFFE27A);
    _star(c, const Offset(70, 160), 14, p);
    _star(c, const Offset(335, 140), 11, p);
    _star(c, const Offset(320, 310), 9, p);
    _star(c, const Offset(60, 320), 9, p);
    c.restore();
  }

  void _star(Canvas c, Offset o, double k, Paint p) {
    final path = Path()
      ..moveTo(o.dx, o.dy - k)
      ..quadraticBezierTo(o.dx, o.dy, o.dx + k, o.dy)
      ..quadraticBezierTo(o.dx, o.dy, o.dx, o.dy + k)
      ..quadraticBezierTo(o.dx, o.dy, o.dx - k, o.dy)
      ..quadraticBezierTo(o.dx, o.dy, o.dx, o.dy - k)
      ..close();
    c.drawPath(path, p);
  }

  // ---- floating music notes -----------------------------------------------
  void _notes(Canvas c, double t) {
    const notes = [
      (Offset(56, 250), Color(0xFFFF8AD8), 0.0),
      (Offset(338, 230), Color(0xFF3EF0C4), 0.33),
      (Offset(306, 150), Color(0xFFFFE27A), 0.66),
    ];
    for (final n in notes) {
      final p = (t + n.$3) % 1.0;
      final op = p < 0.2 ? p / 0.2 : (1 - p) / 0.8;
      final pos = n.$1 + Offset(0, 20 - 90 * p);
      _note(c, pos, n.$2.withAlpha((op.clamp(0.0, 1.0) * 255).round()));
    }
  }

  void _note(Canvas c, Offset p, Color col) {
    final paint = Paint()..color = col;
    c.save();
    c.translate(p.dx, p.dy);
    c.rotate(-0.2);
    _oval(c, 0, 0, 9, 6.5, paint);
    c.drawRect(const Rect.fromLTWH(6, -30, 3.5, 30), paint);
    final flag = Path()
      ..moveTo(9.5, -30)
      ..quadraticBezierTo(24, -22, 15, -9)
      ..quadraticBezierTo(19, -20, 9.5, -20)
      ..close();
    c.drawPath(flag, paint);
    c.restore();
  }

  // ---- the character ------------------------------------------------------
  void _hero(Canvas c, double t, double swing, double lift) {
    c.save();
    c.translate(0, 6 - 20 * lift); // bounce
    _rotAbout(c, const Offset(200, 360), swing * 0.07, () {
      // squash and stretch
      c.translate(200, 360);
      c.scale(1.02 - 0.04 * lift, 0.97 + 0.06 * lift);
      c.translate(-200, -360);

      // legs
      _rotAbout(c, const Offset(172, 320), _rad(_lerp(-10, 14, lift)), () {
        c.translate(0, -8 * lift);
        _leg(c, 160, 170);
      });
      _rotAbout(c, const Offset(228, 320), _rad(_lerp(-10, 14, 1 - lift)), () {
        c.translate(0, -8 * (1 - lift));
        _leg(c, 214, 232);
      });

      // arms (behind the body)
      _rotAbout(c, const Offset(132, 240), _rad(_lerp(30, -120, lift)), () {
        _arm(c, const Offset(132, 240), const Offset(70, 280), const Offset(64, 284));
      });
      _rotAbout(c, const Offset(268, 240), _rad(_lerp(120, -30, lift)), () {
        _arm(c, const Offset(268, 240), const Offset(330, 280), const Offset(336, 284));
      });

      _body(c);
      _headphones(c);
      _face(c, t);
    });
    c.restore();
  }

  void _leg(Canvas c, double x, double shoeCx) {
    final legRect = Rect.fromLTWH(x, 318, 26, 46);
    final legPaint = Paint()
      ..shader = const LinearGradient(colors: [Color(0xFFFFC260), _orangeDark])
          .createShader(legRect);
    c.drawRRect(RRect.fromRectAndRadius(legRect, const Radius.circular(13)), legPaint);

    final shoeRect = Rect.fromCenter(center: Offset(shoeCx, 372), width: 52, height: 28);
    c.drawOval(
      shoeRect,
      _radial(shoeRect, .35, .3, .8, const [Color(0xFF8CF3FF), Color(0xFF1B6BD6)]),
    );
    _oval(c, shoeCx - 6, 367, 9, 4, Paint()..color = Colors.white.withAlpha(140));
  }

  void _arm(Canvas c, Offset shoulder, Offset lineEnd, Offset hand) {
    final dark = Paint()
      ..color = _orangeDark
      ..strokeWidth = 22
      ..strokeCap = StrokeCap.round;
    final light = Paint()
      ..color = _orange
      ..strokeWidth = 16
      ..strokeCap = StrokeCap.round;
    c.drawLine(shoulder, lineEnd, dark);
    c.drawLine(shoulder, lineEnd, light);

    final r = Rect.fromCircle(center: hand, radius: 19);
    c.drawOval(
      r,
      _radial(r, .35, .3, .9, const [Color(0xFFFF8AD8), Color(0xFF8A2BE2)]),
    );
    c.drawCircle(hand + const Offset(-6, -7), 6, Paint()..color = Colors.white.withAlpha(150));
  }

  void _body(Canvas c) {
    final r = Rect.fromCenter(center: const Offset(200, 235), width: 192, height: 208);
    c.drawOval(
      r,
      _radial(r, .35, .28, .85,
          const [Color(0xFFFFE9A8), Color(0xFFFFA63D), Color(0xFFE2501F)],
          const [0.0, 0.45, 1.0]),
    );
    // belly
    _oval(c, 200, 262, 62, 50, Paint()..color = const Color(0x59FFF4CF));
    // glossy highlight
    c.save();
    c.translate(160, 170);
    c.rotate(_rad(-28));
    _oval(c, 0, 0, 34, 18, Paint()..color = Colors.white.withAlpha(128));
    c.restore();
  }

  void _headphones(Canvas c) {
    final rect = Rect.fromCircle(center: const Offset(200, 200), radius: 82);
    c.drawArc(
      rect, math.pi, math.pi, false,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 12
        ..strokeCap = StrokeCap.round
        ..color = const Color(0xFF3B1A8F),
    );
    c.drawArc(
      rect, math.pi, math.pi, false,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 5
        ..strokeCap = StrokeCap.round
        ..color = const Color(0xFF8A5CFF),
    );
    for (final x in const [100.0, 270.0]) {
      final cup = Rect.fromLTWH(x, 190, 30, 50);
      c.drawRRect(
        RRect.fromRectAndRadius(cup, const Radius.circular(14)),
        _radial(cup, .35, .3, .9, const [Color(0xFFFF8AD8), Color(0xFF8A2BE2)]),
      );
      c.drawRRect(
        RRect.fromRectAndRadius(Rect.fromLTWH(x + 4, 196, 8, 22), const Radius.circular(4)),
        Paint()..color = Colors.white.withAlpha(115),
      );
    }
  }

  void _face(Canvas c, double t) {
    // blink once per cycle
    final blink = (t > 0.93 && t < 0.97) ? 0.1 : 1.0;
    c.save();
    c.translate(200, 222);
    c.scale(1, blink);
    c.translate(-200, -222);

    for (final x in const [170.0, 230.0]) {
      final r = Rect.fromCenter(center: Offset(x, 222), width: 42, height: 52);
      c.drawOval(
        r,
        _radial(r, .35, .3, .9, const [Colors.white, Color(0xFFD9DCFF)]),
      );
    }
    final pupil = Paint()..color = const Color(0xFF2A1260);
    c.drawCircle(const Offset(174, 226), 12, pupil);
    c.drawCircle(const Offset(226, 226), 12, pupil);
    final glint = Paint()..color = Colors.white;
    c.drawCircle(const Offset(178, 220), 4.5, glint);
    c.drawCircle(const Offset(230, 220), 4.5, glint);
    c.restore();

    // cheeks
    final cheek = Paint()..color = const Color(0x99FF5D8F);
    _oval(c, 140, 258, 13, 8, cheek);
    _oval(c, 260, 258, 13, 8, cheek);

    // mouth
    final mouthFill = Paint()..color = const Color(0xFF5A1530);
    final mouthLine = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 4
      ..strokeJoin = StrokeJoin.round
      ..color = const Color(0xFF5A1530);

    if (online) {
      final m = Path()
        ..moveTo(168, 262)
        ..quadraticBezierTo(200, 306, 232, 262)
        ..close();
      c.drawPath(m, mouthFill);
      c.drawPath(m, mouthLine);
      final tongue = Path()
        ..moveTo(184, 280)
        ..quadraticBezierTo(200, 266, 216, 280)
        ..quadraticBezierTo(200, 290, 184, 280)
        ..close();
      c.drawPath(tongue, Paint()..color = const Color(0xFFFF7A9C));
    } else {
      final m = Path()
        ..moveTo(178, 266)
        ..quadraticBezierTo(200, 288, 222, 266)
        ..close();
      c.drawPath(m, mouthFill);
      c.drawPath(m, mouthLine);
    }
  }

  @override
  bool shouldRepaint(covariant _DancerPainter old) => old.online != online;
}

// ---------------------------------------------------------------------------
// 2. THE FULL SCREEN
// ---------------------------------------------------------------------------

class OfflineScreen extends StatelessWidget {
  const OfflineScreen({
    super.key,
    required this.onRetry,
    this.online = false,
    this.connecting = false,
    this.onContinueOffline,
  });

  final VoidCallback onRetry;
  final bool online;
  final bool connecting;

  /// If set, a "Continue offline" link is shown (good for offline-first apps).
  final VoidCallback? onContinueOffline;

  @override
  Widget build(BuildContext context) {
    return Material(
      child: DecoratedBox(
        decoration: const BoxDecoration(
          gradient: RadialGradient(
            center: Alignment(0, -0.5),
            radius: 1.2,
            colors: [Color(0xFF2B1A6B), Color(0xFF12093A)],
          ),
        ),
        child: SafeArea(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Flexible(child: OfflineDancer(online: online)),
                    const SizedBox(height: 4),
                    Text(
                      online ? 'You’re back online!' : 'You’re offline',
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 32,
                        fontWeight: FontWeight.w800,
                        height: 1.1,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      online
                          ? 'Connection restored. Everything is syncing.'
                          : 'No connection right now. Turn on Wi‑Fi or mobile data to keep going.',
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        color: Color(0xFFCFC6FF),
                        fontSize: 16,
                        height: 1.35,
                      ),
                    ),
                    const SizedBox(height: 20),
                    if (!online)
                      FilledButton(
                        onPressed: connecting ? null : onRetry,
                        style: FilledButton.styleFrom(
                          backgroundColor: const Color(0xFFFFCF4A),
                          foregroundColor: const Color(0xFF3A2200),
                          disabledBackgroundColor: const Color(0xFFFFCF4A).withAlpha(190),
                          disabledForegroundColor: const Color(0xFF3A2200),
                          shape: const StadiumBorder(),
                          padding: const EdgeInsets.symmetric(horizontal: 36, vertical: 14),
                          textStyle: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                        ),
                        child: Text(connecting ? 'Connecting…' : 'Try again'),
                      ),
                    if (!online && onContinueOffline != null)
                      TextButton(
                        onPressed: onContinueOffline,
                        child: const Text(
                          'Continue offline',
                          style: TextStyle(color: Color(0xFFCFC6FF)),
                        ),
                      ),
                    const SizedBox(height: 16),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// 3. THE GATE: wrap your app once, it handles everything
// ---------------------------------------------------------------------------

class ConnectivityGate extends StatefulWidget {
  const ConnectivityGate({
    super.key,
    required this.child,
    this.allowContinueOffline = true,
  });

  final Widget child;

  /// true  = user can tap "Continue offline" and keep using the app.
  /// false = the screen stays until the internet is back.
  final bool allowContinueOffline;

  @override
  State<ConnectivityGate> createState() => _ConnectivityGateState();
}

class _ConnectivityGateState extends State<ConnectivityGate> {
  StreamSubscription<List<ConnectivityResult>>? _sub;
  bool _offline = false;
  bool _celebrating = false;
  bool _checking = false;
  bool _dismissed = false;

  @override
  void initState() {
    super.initState();
    _check();
    _sub = Connectivity().onConnectivityChanged.listen((_) => _check());
  }

  @override
  void dispose() {
    _sub?.cancel();
    super.dispose();
  }

  // Real internet test (Wi-Fi can be connected but have no internet).
  Future<bool> _hasInternet() async {
    try {
      final r = await InternetAddress.lookup('google.com')
          .timeout(const Duration(seconds: 4));
      return r.isNotEmpty && r.first.rawAddress.isNotEmpty;
    } catch (_) {
      return false;
    }
  }

  Future<void> _check() async {
    final ok = await _hasInternet();
    if (!mounted) return;
    if (ok) {
      if (_offline && !_dismissed) {
        setState(() {
          _offline = false;
          _celebrating = true;
        });
        await Future<void>.delayed(const Duration(milliseconds: 1800));
        if (!mounted) return;
        setState(() => _celebrating = false);
      } else {
        setState(() => _offline = false);
      }
      _dismissed = false;
    } else {
      setState(() => _offline = true);
    }
  }

  Future<void> _retry() async {
    setState(() => _checking = true);
    await Future.wait([_check(), Future<void>.delayed(const Duration(milliseconds: 700))]);
    if (mounted) setState(() => _checking = false);
  }

  @override
  Widget build(BuildContext context) {
    final show = (_offline && !_dismissed) || _celebrating;
    return Stack(
      children: [
        widget.child,
        if (show)
          Positioned.fill(
            child: OfflineScreen(
              online: _celebrating,
              connecting: _checking,
              onRetry: _retry,
              onContinueOffline: widget.allowContinueOffline && !_celebrating
                  ? () => setState(() => _dismissed = true)
                  : null,
            ),
          ),
      ],
    );
  }
}
