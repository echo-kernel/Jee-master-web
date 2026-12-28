/* Read-only question-bank diagnostics. This module never mutates input rows. */
(function (root) {
  'use strict';

  function cleanText(value) {
    return String(value == null ? '' : value)
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\\s+/g, ' ')
      .trim()
      .toLocaleLowerCase();
  }

  function auditQuestionBank(rows) {
    const input = Array.isArray(rows) ? rows : [];
    const groups = new Map();
    const ids = new Map();
    const findings = {
      duplicateQuestions: [],
      duplicateIds: [],
      missingAnswers: [],
      invalidAnswerReferences: [],
      missingQuestionText: [],
      incompleteMetadata: []
    };

    input.forEach((q, index) => {
      const item = q && typeof q === 'object' ? q : {};
      const label = { index: index + 1, id: item.id == null ? '' : String(item.id) };
      const text = cleanText(item.question_text);
      if (!text) findings.missingQuestionText.push(label);
      else {
        const key = cleanText(item.subject) + '|' + text;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(label);
      }

      if (item.id !== undefined && item.id !== null && String(item.id).trim()) {
        const id = String(item.id).trim();
        if (!ids.has(id)) ids.set(id, []);
        ids.get(id).push(label);
      }

      const answer = item.answer;
      const hasAnswer = answer !== undefined && answer !== null &&
        !(typeof answer === 'string' && answer.trim() === '') &&
        !(Array.isArray(answer) && answer.length === 0);
      if (!hasAnswer) findings.missingAnswers.push(label);

      const type = String(item.question_type || item.type || '').toLowerCase();
      const isChoice = /^(single_correct|multiple_correct|mcq|mcqm)$/.test(type);
      if (hasAnswer && isChoice && Array.isArray(item.options) && item.options.length) {
        const optionIds = new Set(item.options.map((option, i) =>
          String(option && (option.id ?? option.identifier) != null
            ? (option.id ?? option.identifier)
            : String.fromCharCode(65 + i))));
        const answers = Array.isArray(answer) ? answer : [answer];
        const unknown = answers.map(String).filter(value => !optionIds.has(value));
        if (unknown.length) findings.invalidAnswerReferences.push({
          ...label, answer: answers.map(String), unknownOptions: unknown
        });
      }

      const missing = [];
      ['subject', 'chapter', 'exam', 'question_type'].forEach(field => {
        if (item[field] === undefined || item[field] === null || String(item[field]).trim() === '') missing.push(field);
      });
      if (missing.length) findings.incompleteMetadata.push({ ...label, fields: missing });
    });

    for (const entries of groups.values()) {
      if (entries.length > 1) findings.duplicateQuestions.push(entries);
    }
    for (const entries of ids.values()) {
      if (entries.length > 1) findings.duplicateIds.push(entries);
    }

    const issueCounts = Object.fromEntries(Object.entries(findings).map(([key, value]) => [
      key, key === 'duplicateQuestions' || key === 'duplicateIds'
        ? value.reduce((sum, group) => sum + group.length, 0)
        : value.length
    ]));

    return {
      generatedAt: new Date().toISOString(),
      totalQuestions: input.length,
      issueCounts,
      findings
    };
  }

  const api = { auditQuestionBank };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.JEEBankAudit = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
