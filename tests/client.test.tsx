import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { safeExternalHref } from '../src/lib/api.ts';
import { LandingPage } from '../src/components/LandingPage.tsx';
import { AuthPages } from '../src/components/AuthPages.tsx';

describe('Client Utilities & UI Components', () => {
  it('safeExternalHref permits only http/https URLs and blocks unsafe schemes', () => {
    assert.equal(safeExternalHref('https://developer.mozilla.org/en-US/'), 'https://developer.mozilla.org/en-US/');
    assert.equal(safeExternalHref('http://example.com/docs'), 'http://example.com/docs');
    assert.equal(safeExternalHref('javascript:alert(1)'), null);
    assert.equal(safeExternalHref('data:text/html,<script>alert(1)</script>'), null);
    assert.equal(safeExternalHref('vbscript:msgbox(1)'), null);
    assert.equal(safeExternalHref('/relative/path'), null);
    assert.equal(safeExternalHref(''), null);
    assert.equal(safeExternalHref(null), null);
  });

  it('LandingPage renders core headings, navigation CTAs, and error state', () => {
    const html = renderToStaticMarkup(
      React.createElement(LandingPage, {
        onNavigate: () => {},
        onDemoSignIn: () => {},
        demoLoading: false,
        demoError: 'Sample error notice',
      })
    );

    assert.ok(html.includes('Career Guide'));
    assert.ok(html.includes('Move from career confusion to a clear, step-by-step pathway.'));
    assert.ok(html.includes('Sign In'));
    assert.ok(html.includes('Start Onboarding'));
    assert.ok(html.includes('Sample error notice'));
  });

  it('AuthPages renders login and signup forms with accessible labels and session notices', () => {
    const loginHtml = renderToStaticMarkup(
      React.createElement(AuthPages, {
        mode: 'login',
        onNavigate: () => {},
        onAuthSuccess: () => {},
        onDemoSignIn: () => {},
        demoLoading: false,
        sessionNotice: 'Please sign in again.',
      })
    );
    assert.ok(loginHtml.includes('Welcome back'));
    assert.ok(loginHtml.includes('Email Address'));
    assert.ok(loginHtml.includes('Password'));
    assert.ok(loginHtml.includes('Please sign in again.'));

    const signupHtml = renderToStaticMarkup(
      React.createElement(AuthPages, {
        mode: 'signup',
        onNavigate: () => {},
        onAuthSuccess: () => {},
        onDemoSignIn: () => {},
        demoLoading: false,
      })
    );
    assert.ok(signupHtml.includes('Create your student account'));
    assert.ok(signupHtml.includes('Full Name'));
  });
});
