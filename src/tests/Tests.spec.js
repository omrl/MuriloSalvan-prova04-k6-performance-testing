import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/latest/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.1/index.js';
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

export const requestDuration = new Trend('request_duration', true);
export const RateContentOK = new Rate('content_OK');

export const options = {
  thresholds: {
    http_req_failed: ['rate<0.05'],
    request_duration: ['p(95)<2000'],
    content_OK: ['rate>0.95']
  },
  // Rampa: sobe, sustenta, desce
  stages: [
    { duration: '30s', target: 3 },
    { duration: '1m', target: 10 },
    { duration: '30s', target: 0 }
  ]
};

export function handleSummary(data) {
  return {
    './src/output/index.html': htmlReport(data),
    stdout: textSummary(data, { indent: ' ', enableColors: true })
  };
}

export default function () {
  const baseUrl = 'https://www.fueltech.com.br';
  const OK = 200;

  const endpoints = [
    { name: 'Home', path: '/' },
    { name: 'Busca', path: '/search/suggest.json?q=ft600' },
    { name: 'Contato', path: '/pages/contato' }
  ];

  endpoints.forEach(endpoint => {
    const res = http.get(`${baseUrl}${endpoint.path}`, {
      tags: { name: endpoint.name }
    });

    requestDuration.add(res.timings.duration, { name: endpoint.name });
    RateContentOK.add(res.status === OK);

    check(res, {
      [`GET ${endpoint.name} - Status 200`]: () => res.status === OK
    });

    sleep(1);
  });
}
