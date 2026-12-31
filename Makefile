.DEFAULT_GOAL := web
.PHONY: web check
PORT ?= 0

web:
	exec python3 scripts/serve-web.py --port "$(PORT)" $(WEB_ARGS)

check:
	@node --test tests/browser.test.mjs
	@set -e; for file in web/*.mjs; do node --check "$$file"; done
	@cargo fmt --all -- --check
	@cargo clippy --all-targets --all-features -- -D warnings
	@cargo test --all-targets --all-features
	@uv run --no-project python -m unittest tests/test_i18n_pipeline.py
	@cargo build --release
	@shellcheck scripts/*.sh
	@./scripts/doctor.sh
