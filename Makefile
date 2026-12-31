PORT ?= 8000
.PHONY: build check doctor help push run test web-runtime

help:
	@echo "Targets: help check doctor web-runtime run test build push"

check:
	@node --test tests/browser.test.mjs
	@node --check web/arcade.mjs
	@node --check web/input.mjs
	@cargo fmt --all -- --check
	@cargo clippy --all-targets --all-features -- -D warnings
	@cargo test --all-targets --all-features
	@uv run --no-project python -m unittest tests/test_i18n_pipeline.py
	@cargo build --release
	@shellcheck scripts/*.sh
	@./scripts/doctor.sh

doctor:
	@./scripts/doctor.sh

web-runtime:
	@python3 scripts/web-runtime.py

run:
	@exec python3 scripts/serve-web.py --port "$(PORT)"

test:
	@cargo test --all-targets --all-features

build:
	@cargo build --release

push:
	git push gitlab HEAD:main
	git push github HEAD:main
