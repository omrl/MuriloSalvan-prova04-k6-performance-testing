import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/latest/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.1/index.js';
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

export const getCepDuration = new Trend('get_cep', true);
export const RateContentOK = new Rate('content_OK');

export const options = {
  thresholds: {
    http_req_duration: ['p(90)<6800'],
    http_req_failed: ['rate<0.25']
  },
  vus: 7,
  stages: [
    { duration: '30s', target: 7 },
    { duration: '1m', target: 50 },
    { duration: '1m', target: 92 },
    { duration: '30s', target: 92 },
    { duration: '30s', target: 0 }
  ]
};

export function handleSummary(data) {
  return {
    './src/output/index.html': htmlReport(data),
    stdout: textSummary(data, { indent: ' ', enableColors: true })
  };
}

const ceps = [
  '01001000', // São Paulo - SP
  '88802200', // Criciúma - SC
  '20040020', // Rio de Janeiro - RJ
  '70040010', // Brasília - DF
  '30140071', // Belo Horizonte - MG
  '80010000', // Curitiba - PR
  '90010150' // Porto Alegre - RS
];

export default function () {
  const baseUrl = 'https://viacep.com.br/ws';
  const OK = 200;

  const cep = ceps[Math.floor(Math.random() * ceps.length)];

  const res = http.get(`${baseUrl}/${cep}/json/`, {
    tags: { name: 'GET /ws/{cep}/json/' }
  });

  getCepDuration.add(res.timings.duration);

  const contentOK =
    res.status === OK &&
    res.json('cep') === `${cep.slice(0, 5)}-${cep.slice(5)}`;
  RateContentOK.add(contentOK);

  check(res, {
    'GET CEP - Status 200': () => res.status === OK,
    'GET CEP - CEP retornado confere': () => contentOK
  });

  sleep(5);
}
