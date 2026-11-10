'use client'

import { Download, FileText } from 'lucide-react'
import { formatDate, student, studentDocuments, type StudentDocument } from '@/lib/ais-data'
import { PageHeader } from './page-header'

function downloadDocument(doc: StudentDocument) {
  const content = [
    'Technická univerzita v Košiciach',
    'Akademický informačný systém AIS TUKE',
    '',
    doc.name.toUpperCase(),
    '',
    `Študent: ${student.name}`,
    `Študijný program: ${student.programme}`,
    `Akademický rok: 2026/2027`,
    `Dátum vydania: ${formatDate(doc.issued)}`,
    '',
    doc.description,
  ].join('\n')

  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = doc.fileName
  link.click()
  URL.revokeObjectURL(url)
}

export function DocumentsView() {
  return (
    <>
      <PageHeader title="Dokumenty" subtitle="Potvrdenia, výpisy a žiadosti na stiahnutie" />

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">Dokument</th>
                <th scope="col" className="px-5 py-3 font-medium">Vydané</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">
                  <span className="sr-only">Stiahnuť</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {studentDocuments.map((doc) => (
                <tr key={doc.id} className="bg-white transition-colors hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                        <FileText className="size-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-medium text-slate-800">{doc.name}</p>
                        <p className="text-xs text-slate-400">{doc.description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 tabular-nums">{formatDate(doc.issued)}</td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => downloadDocument(doc)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-blue-600 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      aria-label={`Stiahnuť ${doc.name}`}
                    >
                      <Download className="size-4" aria-hidden="true" />
                      Stiahnuť
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
