import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:al_hakim_mobile/core/api.dart';

class ApiAdapter implements HttpClientAdapter {
  final ResponseBody Function(RequestOptions) respond;
  ApiAdapter(this.respond);
  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<dynamic>? cancelFuture,
  ) async => respond(options);
  @override
  void close({bool force = false}) {}
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));
  test('production domain and all three student routes use HTTPS and the student session', () async {
    expect(PortalApi.base, 'https://alhakimcenter.com');
    final paths = <String>[];
    final dio = Dio(BaseOptions(baseUrl: PortalApi.base));
    dio.httpClientAdapter = ApiAdapter((request) {
      expect(request.uri.scheme, 'https');
      expect(request.uri.host, 'alhakimcenter.com');
      expect(request.headers['Cookie'], 'ah_student=test-session');
      paths.add(request.uri.path);
      return ResponseBody.fromString(
        '{"items":[]}',
        200,
        headers: {
          Headers.contentTypeHeader: [Headers.jsonContentType],
        },
      );
    });
    final api = PortalApi('student', client: dio)
      ..cookie = 'ah_student=test-session';
    for (final endpoint in ['/progress', '/lessons', '/announcements']) {
      expect(await api.get(endpoint), {'items': []});
    }
    expect(paths, [
      '/api/student/progress',
      '/api/student/lessons',
      '/api/student/announcements',
    ]);
  });
  test(
    'expired sessions request a new login and HTML cannot appear as empty data',
    () async {
      final dio = Dio(BaseOptions(baseUrl: PortalApi.base));
      var expired = false;
      final api = PortalApi('student', client: dio)
        ..onExpired = () => expired = true;
      dio.httpClientAdapter = ApiAdapter(
        (_) => ResponseBody.fromString(
          '{"error":"Connectez-vous."}',
          401,
          headers: {
            Headers.contentTypeHeader: [Headers.jsonContentType],
          },
        ),
      );
      await expectLater(
        api.get('/progress'),
        throwsA(isA<ApiFailure>().having((e) => e.status, 'status', 401)),
      );
      expect(expired, true);
      dio.httpClientAdapter = ApiAdapter(
        (_) => ResponseBody.fromString(
          '<html>Page introuvable</html>',
          200,
          headers: {
            Headers.contentTypeHeader: ['text/html'],
          },
        ),
      );
      await expectLater(api.get('/lessons'), throwsA(isA<ApiFailure>()));
    },
  );
}
