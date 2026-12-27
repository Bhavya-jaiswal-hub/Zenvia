import { type FormEvent, useMemo, useState } from 'react';
import { BUSINESS_CONFIG } from '../../config/business';
import reportsJson from '../../data/reports.json';
import type { QualityReport } from '../../types/quality';
import {
  findReportByBatch,
  formatReportDate,
  formatTestType,
  getLatestReport,
  getVisiblePurificationSteps,
  getWhatsAppContactHref,
  normalizeBatchCode,
} from '../../utils/qualityReports';

const REPORTS = reportsJson as QualityReport[];

type SearchStatus = 'idle' | 'found' | 'not-found';

interface ReportDetailsProps {
  report: QualityReport;
  fssaiNumber: string;
}

function ReportDetails({ report, fssaiNumber }: ReportDetailsProps) {
  return (
    <div className="quality-report-details">
      <dl className="report-meta-grid">
        <div className="report-meta-item">
          <dt className="report-meta-term">Batch Code</dt>
          <dd className="report-meta-value report-meta-mono">
            {report.batches.join(', ')}
          </dd>
        </div>

        <div className="report-meta-item">
          <dt className="report-meta-term">Best Before</dt>
          <dd className="report-meta-value">{report.bestBefore}</dd>
        </div>

        <div className="report-meta-item">
          <dt className="report-meta-term">Manufacturing Date</dt>
          <dd className="report-meta-value report-meta-mono-sm">
            {formatReportDate(report.manufacturingDate)}
          </dd>
        </div>

        <div className="report-meta-item">
          <dt className="report-meta-term">Test Date</dt>
          <dd className="report-meta-value report-meta-mono-sm">
            {formatReportDate(report.testDate)}
          </dd>
        </div>

        <div className="report-meta-item">
          <dt className="report-meta-term">Test Type</dt>
          <dd className="report-meta-value">{formatTestType(report.testType)}</dd>
        </div>

        <div className="report-meta-item">
          <dt className="report-meta-term">Lab Name</dt>
          <dd className="report-meta-value">{report.labName}</dd>
        </div>

        {fssaiNumber && (
          <div className="report-meta-item report-meta-item-full">
            <dt className="report-meta-term">Licence</dt>
            <dd className="report-meta-value report-meta-mono-sm">
              FSSAI: {fssaiNumber}
            </dd>
          </div>
        )}
      </dl>

      <div className="report-params-block">
        <h4 className="report-params-heading">Tested Parameters</h4>
        <ul className="report-params-list">
          {report.parameters.map((param, idx) => (
            <li key={`${param.name}-${idx}`} className="report-param-row">
              <div className="report-param-top">
                <span className="report-param-name">{param.name}</span>
                <span className="report-param-reading">
                  {param.value}
                  {param.unit !== '-' ? ` ${param.unit}` : ''}
                </span>
              </div>
              <div className="report-param-limit">
                Permitted limit: {param.permittedLimit}
              </div>
            </li>
          ))}
        </ul>
      </div>

      <a
        href={report.pdfPath}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-secondary quality-pdf-btn"
      >
        <span className="material-symbols-outlined btn-icon" aria-hidden="true">
          picture_as_pdf
        </span>
        <span>View PDF report</span>
      </a>
    </div>
  );
}

export function QualityReportSection() {
  const [query, setQuery] = useState('');
  const [searchStatus, setSearchStatus] = useState<SearchStatus>('idle');
  const [matchedReport, setMatchedReport] = useState<QualityReport | null>(null);
  const [searchedLabel, setSearchedLabel] = useState('');

  const fssaiNumber = BUSINESS_CONFIG.fssaiLicenceNumber.trim();
  const purificationSteps = useMemo(
    () => getVisiblePurificationSteps(BUSINESS_CONFIG.purificationSteps),
    [],
  );
  const latestReport = useMemo(() => getLatestReport(REPORTS), []);
  const whatsappHref = useMemo(
    () => getWhatsAppContactHref(BUSINESS_CONFIG.contact.whatsapp),
    [],
  );

  const hasReports = REPORTS.length > 0;
  const isNotFound = searchStatus === 'not-found';

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = normalizeBatchCode(query);

    if (!cleaned) {
      setSearchStatus('idle');
      setMatchedReport(null);
      setSearchedLabel('');
      return;
    }

    const found = findReportByBatch(REPORTS, query);
    setSearchedLabel(query.trim());

    if (found) {
      setMatchedReport(found);
      setSearchStatus('found');
    } else {
      setMatchedReport(null);
      setSearchStatus('not-found');
    }
  };

  const handleQueryChange = (nextValue: string) => {
    setQuery(nextValue);
    if (nextValue.trim() === '' && searchStatus !== 'idle') {
      setSearchStatus('idle');
      setMatchedReport(null);
      setSearchedLabel('');
    }
  };

  return (
    <section
      id="quality-report"
      aria-labelledby="quality-heading"
      className="quality-section"
    >
      <div className="section-header-group">
        <h2 id="quality-heading" className="section-heading">
          Quality report
        </h2>
        <p className="section-sub">
          Search the batch code printed near the bottle cap to view lab test and
          compliance records.
        </p>

        {fssaiNumber && (
          <div className="fssai-pill" aria-label={`FSSAI Licence ${fssaiNumber}`}>
            <span
              className="material-symbols-outlined fssai-pill-icon"
              aria-hidden="true"
            >
              verified
            </span>
            <span className="fssai-pill-text">FSSAI Lic. No.: {fssaiNumber}</span>
          </div>
        )}
      </div>

      {purificationSteps.length > 0 && (
        <article className="card-elevated quality-card">
          <h3 className="quality-card-title">Purification process</h3>
          <ol className="purification-steps-list">
            {purificationSteps.map((step, index) => (
              <li key={`${step.title}-${index}`} className="purification-step-item">
                <span className="purification-step-index" aria-hidden="true">
                  {index + 1}
                </span>
                <div className="purification-step-body">
                  <div className="purification-step-title">{step.title}</div>
                  <p className="purification-step-desc">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </article>
      )}

      {/* Batch Search & Verification Card */}
      <article className="card-elevated quality-card">
        <form onSubmit={handleSearch} className="quality-search-form" noValidate>
          <label htmlFor="batch-input" className="field-group">
            <span className="field-label">Batch code</span>
            <div className="input-icon-wrap">
              <span
                className={`material-symbols-outlined input-left-icon ${
                  isNotFound ? 'is-error' : ''
                }`}
                aria-hidden="true"
              >
                qr_code_scanner
              </span>
              <input
                id="batch-input"
                type="search"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Enter batch code"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                aria-invalid={isNotFound}
                aria-describedby="batch-input-hint"
                className={`input-field input-field-with-icon input-field-mono ${
                  isNotFound ? 'is-error' : ''
                }`}
              />
            </div>
            <span id="batch-input-hint" className="field-hint">
              Printed near the bottle cap or neck
            </span>
          </label>

          <button type="submit" className="btn-primary">
            <span className="material-symbols-outlined btn-icon" aria-hidden="true">
              search
            </span>
            <span>Search batch</span>
          </button>
        </form>

        {/* Idle / Empty State */}
        {searchStatus === 'idle' && (
          <div role="status" className="alert-box alert-info">
            <span
              className="material-symbols-outlined alert-icon is-info"
              aria-hidden="true"
            >
              info
            </span>
            <div className="alert-content">
              <span className="alert-title">
                {hasReports ? 'No batch selected yet' : 'No batch reports published yet'}
              </span>
              <span className="alert-body">
                {hasReports
                  ? 'Enter the batch code printed on your bottle neck to view its quality report.'
                  : 'Quality reports will appear here as soon as lab test records are uploaded.'}
              </span>
            </div>
          </div>
        )}

        {/* Not Found / Error State */}
        {searchStatus === 'not-found' && (
          <div className="quality-error-stack">
            <div role="alert" className="alert-box alert-error">
              <span
                className="material-symbols-outlined alert-icon is-error"
                aria-hidden="true"
              >
                error
              </span>
              <div className="alert-content">
                <span className="alert-title">
                  {hasReports
                    ? 'Batch code not found'
                    : 'No published report for this batch yet'}
                </span>
                <span className="alert-body">
                  {hasReports
                    ? `No record matched "${searchedLabel}". Check the characters printed near the cap and try again.`
                    : `Reports have not been uploaded yet for "${searchedLabel}". Contact our team if you need this batch certificate.`}
                </span>
              </div>
            </div>

            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary quality-contact-btn"
              >
                <span className="material-symbols-outlined btn-icon" aria-hidden="true">
                  chat
                </span>
                <span>Contact on WhatsApp</span>
              </a>
            ) : (
              <a href="#feedback" className="btn-secondary quality-contact-btn">
                <span className="material-symbols-outlined btn-icon" aria-hidden="true">
                  support_agent
                </span>
                <span>Contact support</span>
              </a>
            )}
          </div>
        )}

        {/* Search Match Found State */}
        {searchStatus === 'found' && matchedReport && (
          <div className="quality-success-stack">
            <div role="status" className="alert-box alert-success">
              <span
                className="material-symbols-outlined alert-icon is-success"
                aria-hidden="true"
              >
                check_circle
              </span>
              <div className="alert-content">
                <span className="alert-title">Batch record located</span>
                <span className="alert-body">
                  Showing verified quality report for batch {searchedLabel}.
                </span>
              </div>
            </div>

            <ReportDetails report={matchedReport} fssaiNumber={fssaiNumber} />
          </div>
        )}
      </article>

      {/* Latest Report Card (shown only when reports exist) */}
      {latestReport && (
        <article className="card-elevated quality-card">
          <div className="latest-report-header">
            <h3 className="quality-card-title">Latest report</h3>
            <span className="latest-report-date">
              Tested {formatReportDate(latestReport.testDate)}
            </span>
          </div>
          <ReportDetails report={latestReport} fssaiNumber={fssaiNumber} />
        </article>
      )}
    </section>
  );
}
