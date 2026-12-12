"""Reload an authenticated Vue session without exposing its cookie to JS."""


def test_cookie_session_me_and_logout(client):
    assert client.get('/api/me').status_code == 401
    created = client.post('/api/register', json={
        'login': 'vueuser', 'nickname': 'Пользователь', 'password': 'TestPassword123!'
    })
    assert created.status_code == 201, created.text
    result = client.get('/api/me')
    assert result.status_code == 200, result.text
    assert result.json() == {'nickname': 'Пользователь', 'role': 'user'}
    assert client.post('/api/logout').status_code == 204
    assert client.get('/api/me').status_code == 401
