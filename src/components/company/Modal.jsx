import React from 'react'
export default function Modal({ title, onClose, children }) {
  return (
    <div className="modal show">
      <div className="box">
        <div className="flex-between">
          <h3>{title}</h3>
          <button className="btn ghost small" onClick={onClose}>
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
