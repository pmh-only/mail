# Changelog

## [4.3.0](https://github.com/pmh-only/mail/compare/v4.2.0...v4.3.0) (2026-12-25)


### Features

* **mailbox:** refresh mail list on new arrivals ([c7772a7](https://github.com/pmh-only/mail/commit/c7772a7af75dbf46aa51ae4febf1ec9e0b89a1f2))


### Bug Fixes

* **ci:** remove redundant mailbox catalog guard ([73954d2](https://github.com/pmh-only/mail/commit/73954d29b90b52814e1aa33712d58c5c2b030862))
* **compose:** keep message format controls visible ([b03170e](https://github.com/pmh-only/mail/commit/b03170e8b782acbc4be50c2fda4486392dcf1bf7))

## [4.2.0](https://github.com/pmh-only/mail/compare/v4.1.0...v4.2.0) (2026-12-10)


### Features

* **compose:** add message format selector ([3e16d70](https://github.com/pmh-only/mail/commit/3e16d70e9a46a547d8445107b4bdcb5783841031))


### Bug Fixes

* **ci:** restore pull request labeling ([247a14d](https://github.com/pmh-only/mail/commit/247a14dbef84e7702a28882b7913d4744c38f40b))
* **mail:** preserve message line spacing ([f21ef56](https://github.com/pmh-only/mail/commit/f21ef56ef16657e0ebf86e8a4a8077b9eb5c0d39))

## [4.1.0](https://github.com/pmh-only/mail/compare/v4.0.1...v4.1.0) (2026-11-12)


### Features

* **privacy:** add full-featured sharing modes and fix select padding ([6e89e46](https://github.com/pmh-only/mail/commit/6e89e460e0e8ed9d22e600aff75d258489e3c57a))


### Bug Fixes

* **mail:** rebuild legacy summaries even when thread keys are unchanged ([f8866cb](https://github.com/pmh-only/mail/commit/f8866cb0d521338942d36c51e1d14a8e7ce7456d))
* **mail:** scope startup thread repair to account-specific message rows ([956d105](https://github.com/pmh-only/mail/commit/956d1054cfa82e3ab1499f2051cd827dfb964c92))
* **privacy:** block automatic refreshes in full-featured shares ([8b4a82d](https://github.com/pmh-only/mail/commit/8b4a82dddf3b29e1190f78d0b01fd2c3c1750480))
* **push:** use web-push v4 named ESM exports ([469f276](https://github.com/pmh-only/mail/commit/469f27633238a156cc4b8709afe57ef7fecaa09e))

## [4.0.1](https://github.com/pmh-only/mail/compare/v4.0.0...v4.0.1) (2026-11-09)


### Bug Fixes

* **notifications:** open mail in top-level windows only ([1623344](https://github.com/pmh-only/mail/commit/1623344300b0084cffceb1aab2f381d818ac3926))
* **notifications:** reuse auxiliary app windows ([71075a4](https://github.com/pmh-only/mail/commit/71075a41be0cc9fb7cea917a8fa2a282009a8c27))

## [4.0.0](https://github.com/pmh-only/mail/compare/v3.0.0...v4.0.0) (2026-10-28)


### ⚠ BREAKING CHANGES

* **sveltekit:** SvelteKit configuration now lives in vite.config.ts and requires Node.js 22.17 or newer. Run the production web process through server.js to preserve runtime ORIGIN support.
* **auth:** use shared OAuth endpoints for OIDC

### Features

* **sveltekit:** migrate to SvelteKit 3 ([26ecec7](https://github.com/pmh-only/mail/commit/26ecec7db7344e8c90242d04d9778847d514e3ef))


### Bug Fixes

* **auth:** use shared OAuth endpoints for OIDC ([4b5b7f8](https://github.com/pmh-only/mail/commit/4b5b7f80ed296a985c80565295c7ab421b873a4c))
* **sveltekit:** correct error recovery and logging ([75269d4](https://github.com/pmh-only/mail/commit/75269d47d10bd6f05d4c4bdaa34333ea4d69eefd))
* **sveltekit:** use grouped root route for error recovery ([0ee6ecb](https://github.com/pmh-only/mail/commit/0ee6ecbe522f2c94b8051daeeed80230f1e78fb6))

## [3.0.0](https://github.com/pmh-only/mail/compare/v2.2.1...v3.0.0) (2026-10-02)


### ⚠ BREAKING CHANGES

* **mail:** remove the POST /api/ai/search endpoint and natural-language search behavior.

### Bug Fixes

* **composer:** add signatures before reply and forward content ([9f0ef3a](https://github.com/pmh-only/mail/commit/9f0ef3adc617db99d27ee8061f7e0bf361d2ca8e))
* **composer:** discard stale initialization results ([f9b11b6](https://github.com/pmh-only/mail/commit/f9b11b6386850a912c90a46ebed97449139d3dda))
* **deps:** restore compatibility and stabilize PR validation ([56c5679](https://github.com/pmh-only/mail/commit/56c56790ba1d160aa46f1b8546561e1ec5da52ea))
* **mail:** restore search and sent message rendering ([f6f47af](https://github.com/pmh-only/mail/commit/f6f47afa7eec72397806f6a2318c864659d76d7e))
* **search:** index full-text queries ([05aa469](https://github.com/pmh-only/mail/commit/05aa469b94d63018e9fecf8f3104b5ab826e04e2))

## [2.2.1](https://github.com/pmh-only/mail/compare/v2.2.0...v2.2.1) (2026-09-17)


### Bug Fixes

* **composer:** address WYSIWYG review feedback ([465244a](https://github.com/pmh-only/mail/commit/465244af33421686e2d5e0af28b4f1f7c59782d6))
* **composer:** align editor with delivered formatting ([662bd38](https://github.com/pmh-only/mail/commit/662bd38fd659ef2a9957e507b69d41363dfadca4))
* **deps:** support imapflow 2 and mermaid peers ([6d1fbeb](https://github.com/pmh-only/mail/commit/6d1fbeb9a9240a51594772efe5babe7a73bc80df))
* **deps:** support nodemailer 10 address types ([951cfc1](https://github.com/pmh-only/mail/commit/951cfc1d0dc99fa08b8369f652047fca9fddc0e4))

## [2.2.0](https://github.com/pmh-only/mail/compare/v2.1.1...v2.2.0) (2026-08-27)


### Features

* **privacy:** add message display modes ([95f61f7](https://github.com/pmh-only/mail/commit/95f61f74d33ec23510c9d101cb6300172e1b7f10))


### Bug Fixes

* **auth:** align OIDC identity mapping ([67df1fa](https://github.com/pmh-only/mail/commit/67df1fa1cf0584da70e56fba518f8211f73aaa71))
* **composer:** keep recipient labels inline on mobile ([b233d8c](https://github.com/pmh-only/mail/commit/b233d8c30d0af2bd125afc975fe9cf5d8bbea3b7))

## [2.1.1](https://github.com/pmh-only/mail/compare/v2.1.0...v2.1.1) (2026-08-13)


### Bug Fixes

* **mail:** preserve self-sent inbox message ([ac0e0d6](https://github.com/pmh-only/mail/commit/ac0e0d6226561d56206ea47330a3da513d4e82d8))

## [2.1.0](https://github.com/pmh-only/mail/compare/v2.0.0...v2.1.0) (2026-08-13)


### Features

* **rostack:** expose concrete mail resources ([d7c2c21](https://github.com/pmh-only/mail/commit/d7c2c210a46273b107655d85928de3b80a6cea30))

## [2.0.0](https://github.com/pmh-only/mail/compare/v1.5.0...v2.0.0) (2026-08-13)


### ⚠ BREAKING CHANGES

* **rostack:** conform to 2026-08-13 specification

### Features

* **docker:** sign published container images ([918b440](https://github.com/pmh-only/mail/commit/918b4400aca9ca7f186ae835cdcea88b6b9bdc58))
* **rostack:** support rostack v1 protocol ([93f318b](https://github.com/pmh-only/mail/commit/93f318b9f4b12893d8968cb41bcc39393bd577ae))


### Bug Fixes

* **rostack:** conform to 2026-08-13 specification ([3923a96](https://github.com/pmh-only/mail/commit/3923a96acb064743d23d6c786b5942254d973328))

## [1.5.0](https://github.com/pmh-only/mail/compare/v1.4.0...v1.5.0) (2026-08-09)


### Features

* **demo:** add long-form sample mail ([ea8e2ef](https://github.com/pmh-only/mail/commit/ea8e2efba46ded7de434c72b42b8b1509dcc00f9))


### Bug Fixes

* **mail:** streamline mobile reader actions ([75a679c](https://github.com/pmh-only/mail/commit/75a679ca5725b045748bec247c24a9fd9a25714b))
* **mail:** style scrolled reader toolbar ([78fbe5e](https://github.com/pmh-only/mail/commit/78fbe5e50067d6b90304a5082f6678559ee4d6bd))

## [1.4.0](https://github.com/pmh-only/mail/compare/v1.3.0...v1.4.0) (2026-08-08)


### Features

* **mail:** consolidate mobile reader actions ([a743ae6](https://github.com/pmh-only/mail/commit/a743ae61e744095b3eb1f3772b02f759ce6caae3))
* **mail:** refine mobile reader headers ([8e08d21](https://github.com/pmh-only/mail/commit/8e08d213ac532151505b353ee639d69b076bffe8))


### Bug Fixes

* **mail:** align mobile actions to right ([bad6739](https://github.com/pmh-only/mail/commit/bad67398d46f8d1f7ad4b7434351c47089a0abcf))
* **mail:** move details toggle into mobile toolbar ([61eb9d3](https://github.com/pmh-only/mail/commit/61eb9d300f93ef59fd402febedee093fb89c2f7c))

## [1.3.0](https://github.com/pmh-only/mail/compare/v1.2.0...v1.3.0) (2026-08-08)


### Features

* **mail:** collapse message header details ([5653b22](https://github.com/pmh-only/mail/commit/5653b224e7081da4209f6584e6d3bc3297d6e747))
* **mail:** compact remote content warnings ([6efe1eb](https://github.com/pmh-only/mail/commit/6efe1eb369ba122353fb3c6aad8e7bd18b7e635f))
* **mail:** streamline message reader actions ([7617d58](https://github.com/pmh-only/mail/commit/7617d58c8ed7a139e7bae14c600c181fd5baa98d))


### Bug Fixes

* **mail:** preserve reader scroll behavior ([5e52368](https://github.com/pmh-only/mail/commit/5e523689afd7c5502b24dcc2c39f02052316f2d9))
* **thread:** keep reply menu within viewport ([d10fe3a](https://github.com/pmh-only/mail/commit/d10fe3adc4db8c7440d394a0caa482f556b5b162))
* **ui:** correct overlay behavior and theming ([d80c693](https://github.com/pmh-only/mail/commit/d80c6938e0a19510841e65e31428a0f0ee0cc982))

## [1.2.0](https://github.com/pmh-only/mail/compare/v1.1.1...v1.2.0) (2026-08-07)


### Features

* **mailbox:** add configurable default mailbox for pageload without a mailbox hint ([c010fd2](https://github.com/pmh-only/mail/commit/c010fd2bcfcfd03ed74c403ef91be54db7d9f639))
* **mailbox:** open simplified cards on double click ([4317578](https://github.com/pmh-only/mail/commit/43175789a33433591388137a7928d19e5efa5b9a))
* **theme:** add solid off preset ([7de8696](https://github.com/pmh-only/mail/commit/7de8696a8b26ebcb6396668cdcb27c47ef01db22))


### Bug Fixes

* **dev:** run worker through dotenv cli ([eb16c02](https://github.com/pmh-only/mail/commit/eb16c0241db58a45af93c04f6cbc9cf53050dc55))
* **mailbox:** raise search suggestion layer ([9fb4927](https://github.com/pmh-only/mail/commit/9fb4927f20c4f7cf6473eafd468c6a63e897bf5e))
* **mailbox:** rename simplified mode to card mode ([bd65808](https://github.com/pmh-only/mail/commit/bd658087b967db53365626be2b1f83e54d11b1d7))
* **mail:** fill message content pane ([7095349](https://github.com/pmh-only/mail/commit/7095349017b3b00b4907412fed46f6d0671b352f))
* **mail:** make mail list and content panes transparent like settings ([c0e1125](https://github.com/pmh-only/mail/commit/c0e112588b05220e70464358b86da4e713c7f393))
* **share:** let the shared mail screen follow the theme setting ([1189f18](https://github.com/pmh-only/mail/commit/1189f1888271fca4c69c3c09071f9f7a522c672c))
* **test:** pin quiet-hours malformed-config test to a fixed timestamp ([ba94843](https://github.com/pmh-only/mail/commit/ba948437f802a44582fde03049ace02bb63d7470))
* **theme:** add translucent themed surfaces ([392a3fc](https://github.com/pmh-only/mail/commit/392a3fccb5a36472cd10e2f37c6ad9fc4bb98431))

## [1.1.1](https://github.com/pmh-only/mail/compare/v1.1.0...v1.1.1) (2026-08-05)


### Bug Fixes

* **ci:** use PAT token ([1eed75c](https://github.com/pmh-only/mail/commit/1eed75cadca4e725a39dbc6a93010286e0697cff))

## [1.1.0](https://github.com/pmh-only/mail/compare/v1.0.0...v1.1.0) (2026-08-05)


### Features

* **ci:** add build warning fails ([3295b91](https://github.com/pmh-only/mail/commit/3295b918c37a1cf0bc11eb2b30a4a055e8203b95))
* **ci:** add test coverage report ([6156fe0](https://github.com/pmh-only/mail/commit/6156fe0071dbd409e9946f2f8c69a5bd28137214))
* **ci:** enforce test coverage for ai agents ([65ea447](https://github.com/pmh-only/mail/commit/65ea447415add542cdbc590b390ead06deda7f47))
* **ci:** split Docker release builds ([5e8086b](https://github.com/pmh-only/mail/commit/5e8086b1665310f7c693a58e1a1cddc336762ec5))


### Bug Fixes

* **auth:** align passkey with Better Auth ([9d4917e](https://github.com/pmh-only/mail/commit/9d4917e2d221ccb8a223c0f88bd5634e9ad1f952))
* **ci:** configure release please package ([8a368b6](https://github.com/pmh-only/mail/commit/8a368b652220990b0b7de25cbb8a354ef39e45e4))
* **ci:** create index metadata only on docker build workflow ([c7eedc1](https://github.com/pmh-only/mail/commit/c7eedc1e00c14c05c2e18c4fe5a67a7aa8a4a95d))
* **ci:** eliminate area label validation race ([5659ba3](https://github.com/pmh-only/mail/commit/5659ba3b346609b6fefbc450232fd00b7d0fe44f))
* **ci:** ignore generated changelog formatting ([aaa9767](https://github.com/pmh-only/mail/commit/aaa97672677b82d478a8d6307db46d0f8c7f1a51))
* **ci:** reduce build warnings ([b62847e](https://github.com/pmh-only/mail/commit/b62847ec0aa7a3b307321da6e0ce4c4abefceb35))
* **ci:** use different namespace for docker image layer ([2e8e4cc](https://github.com/pmh-only/mail/commit/2e8e4cc7d63784b74affe36955a2cc395a512435))
* **security:** hash API keys with scrypt ([df9197a](https://github.com/pmh-only/mail/commit/df9197a89597be516f1bca2ba30ec89eeecaa31d))
* **web:** support Svelte 5.55.7 builds ([99979a7](https://github.com/pmh-only/mail/commit/99979a73b6cf251a23491b548fc28300760720df))
* **web:** synchronize sidebar width preference ([ba8b752](https://github.com/pmh-only/mail/commit/ba8b752c17ae7a846cbf20e72f54374df9c22435))


### Reverts

* feat(ci): add test coverage report ([28c7bd9](https://github.com/pmh-only/mail/commit/28c7bd9af6d0bda070554f3da699d39bfd12ecfc))
