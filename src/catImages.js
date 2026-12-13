import beverages from './assets/beverages.webp'

// product category pictures from the Stitch design; anything that fails to load falls back to an icon tile
export const CAT_IMG = {
  Dairy: 'https://lh3.googleusercontent.com/aida/ALJJyrBnXUaKi8RJLzMapFB3MqyeVKqPvDeAMBMQWu1XF784mC2RNtSLQ9t8jJGUvPdTXV04atFg2ybxoc1zNsgPwzJYgNGKnNglYbBPcRB4b1yL-LE3LS_NUxmShoaKFh3VQYoke-g7mxgM47HS9IPd2vPCcDNezPfBGNRytol4O6IA-BkigqKwjG1RoHeKuh6gtbrdHoLLflXrtUD83ozoloJdZMMdFUdSfEbQkVuFl6XebxlR',
  Bakery: 'https://lh3.googleusercontent.com/aida/ALJJyrBgPN7qMoun3ZFcnJM692OltRWdJWn-XgW2lZg5NNg0ez76oB4dnupM_NAfP-vtmv2-4hDSyl0H5KRMsPRDwhQGRyiPc1NQhuLnwRH5Cz-6EcKhC1If27CLFeMwx3qsSXmTwUtPoBdOIaica_8zv9ukPlZ4cs9vZ6y96TqKAGaPES7VTSlHWE-uRKJJeA5WtgWhepEJVqDkO5xw2YrbuV4obI-_Shp0KL-yYrzmvDNFLTCcTA',
  Snacks: 'https://lh3.googleusercontent.com/aida/ALJJyrC6zkyeQDkWdFUf2Gdj9tMh2h_5Hvc1Hn-Von5nS_1Bkx83BMDJ_utDaMcohkSMtYYYyRz-7QrF4-EElKfFnNYXU1mh-QLgKPXn1e1xTVGqlvwkI1O01NDEQ3pFgglKmVptHgk9IznWn3k1xhx56902OHxobk9m_IiB2WFMESRg_4wpcukHFwrLoszPgFYeL_ZBGLuelGf4uANgGrohog3HlVj5cwmo7c_Jqnz-IXTS5WGpzA',
  'Packaged food': 'https://lh3.googleusercontent.com/aida/ALJJyrCdIk_RtcL55IjQS8BXh9NMwdQbRCiT_7BnNm5PiR9b7CTPY0_zI2vPkYK0IjD2GwswIQGmJEsFE1MpFIma7OpBL9BuLpOSsD56sbf42--yxzKf4B6wsHarQWjWzMOtM5vhJcx0YIC9QRPHfc-VEpKXGbM39j5BlGGssdc5lQ5QxGXsYng3FR35c0zdxOsfAbKmyerEnlflbHbkAxdo_usMU8hZepUSie3BpxASJS94enE-w-o',
  Beverages: beverages,
}

export const CAT_ICON = {
  Dairy: 'egg',
  Bakery: 'bakery_dining',
  Beverages: 'local_drink',
  Snacks: 'cookie',
  'Packaged food': 'grocery',
  Frozen: 'ac_unit',
  'Personal care': 'soap',
}
